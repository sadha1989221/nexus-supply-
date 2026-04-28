import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')!
const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID')!
const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN')!
const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER')!
const TWILIO_WHATSAPP_NUMBER = Deno.env.get('TWILIO_WHATSAPP_NUMBER')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

serve(async (req) => {
  try {
    const payload = await req.json()
    console.log("Disruption event received:", payload)

    // Triggered by INSERT on 'disruptions' table
    const disruption = payload.record
    const { route_id, label, delay_hours, location } = disruption

    // 1. Fetch affected shipments
    const { data: shipments, error: shipError } = await supabase
      .from('shipments')
      .select('id, owner_phone, controller_phone, cargo, progress')
      .eq('route_id', route_id)

    if (shipError) throw shipError
    if (!shipments || shipments.length === 0) {
      return new Response(JSON.stringify({ message: "No shipments affected" }), { status: 200 })
    }

    console.log(`Analyzing ${shipments.length} affected shipments...`)

    const results = []

    for (const ship of shipments) {
      if (!ship.owner_phone && !ship.controller_phone) continue

      // 2. Use AI (Gemini) to compose a smart alert
      const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are an AI Logistics Coordinator. 
              Disruption: ${label} at ${location}. 
              Delay: ${delay_hours} hours.
              Shipment ID: ${ship.id} carrying ${ship.cargo}.
              
              Task: Compose a critical alert for the Ship Captain/Owner.
              Requirement:
              - Start with: 'Ship Captain Alert: ${ship.id} is rerouting due to ${label}'
              - Include an estimated delay of ${delay_hours}h.
              - Provide two clear options:
                1. 'Reply CANCEL to abort and return to origin.'
                2. 'Reply TRANSFER to move cargo to the next available vessel at the nearest port.'
              - Keep it concise and professional.
              
              Output only the final message text.`
            }]
          }]
        })
      })

      const aiData = await aiResponse.json()
      const messageText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || 
        `Ship Captain Alert: ${ship.id} is rerouting due to ${label}. Expected delay: ${delay_hours}h. Options: Reply CANCEL to abort or TRANSFER to reroute cargo.`

      // 3. Send SMS and WhatsApp via Twilio
      const sendTwilio = async (to: string, isWhatsApp: boolean) => {
        const from = isWhatsApp ? `whatsapp:${TWILIO_WHATSAPP_NUMBER}` : TWILIO_PHONE_NUMBER
        const formattedTo = isWhatsApp ? `whatsapp:${to}` : to
        
        const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            From: from,
            To: formattedTo,
            Body: messageText
          })
        })
        return res.ok
      }

      const phones = [ship.owner_phone, ship.controller_phone].filter(Boolean)
      for (const phone of phones) {
        // Send SMS
        await sendTwilio(phone, false)
        // Send WhatsApp
        await sendTwilio(phone, true)
      }

      results.push({ shipmentId: ship.id, status: 'Alerted' })
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    })

  } catch (err) {
    console.error("Error in Edge Function:", err)
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
})
