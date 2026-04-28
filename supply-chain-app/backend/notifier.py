import httpx
import os
from dotenv import load_dotenv
import asyncio

load_dotenv()

# CallMeBot WhatsApp API (Free & Simple)
CALLMEBOT_API_KEY = os.getenv("CALLMEBOT_API_KEY")
N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL")

# Resend API Configuration
RESEND_API_KEY = os.getenv("RESEND_API_KEY")
RESEND_URL = "https://api.resend.com/emails"
RESEND_FROM = "NexusFlow <onboarding@resend.dev>" # Required for Resend Sandbox/Trial

async def send_email_notification(to_email: str, subject: str, body: str):
    """
    Sends an email notification using the Resend API with a professional template.
    Falls back to simulation if RESEND_API_KEY is missing.
    """
    if not RESEND_API_KEY:
        print(f"--- [RESEND SIMULATION] ---")
        print(f"TO: {to_email}")
        print(f"SUBJECT: {subject}")
        print(f"BODY: {body}")
        print(f"---------------------------")
        return True

    try:
        # Premium HTML Template matching user design
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
            </style>
        </head>
        <body style="margin: 0; padding: 0; background-color: #020617; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; margin-top: 40px; margin-bottom: 40px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
                
                <!-- Header with Globe Background -->
                <div style="background: #020617 url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1000&auto=format&fit=crop'); background-size: cover; background-position: center; padding: 60px 40px; text-align: left; color: white;">
                    <div style="display: flex; align-items: center; margin-bottom: 40px;">
                        <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #00d2ff 0%, #0096ff 100%); border-radius: 8px; margin-right: 12px; display: inline-block; vertical-align: middle;"></div>
                        <span style="font-size: 20px; font-weight: 800; letter-spacing: 2px; vertical-align: middle;">NEXUSFLOW</span>
                    </div>
                    
                    <h1 style="font-size: 36px; font-weight: 800; margin: 0; line-height: 1.2;">Welcome to <br/><span style="color: #00d2ff;">NEXUSFLOW!</span></h1>
                    <p style="font-size: 16px; color: #cbd5e1; margin-top: 20px; max-width: 400px; line-height: 1.5;">You're now part of a smarter way to manage, monitor, and optimize global supply chains.</p>
                </div>

                <!-- Main Body -->
                <div style="padding: 60px 40px; text-align: center; background: white;">
                    <div style="font-size: 64px; margin-bottom: 24px;">🎉</div>
                    <h2 style="color: #0f172a; font-size: 28px; font-weight: 800; margin-bottom: 12px;">Congratulations!</h2>
                    <p style="color: #64748b; font-size: 18px; margin-bottom: 32px;">You have successfully joined <span style="color: #00d2ff; font-weight: 600;">NexusFlow</span>.</p>
                    <p style="color: #64748b; font-size: 15px; line-height: 1.6; margin-bottom: 48px; max-width: 480px; margin-left: auto; margin-right: auto;">
                        {body.replace(chr(10), '<br>')}
                    </p>
                    
                    <!-- Feature Grid -->
                    <div style="margin-bottom: 48px;">
                        <table style="width: 100%; border-collapse: separate; border-spacing: 12px;">
                            <tr>
                                <td style="background: #f8fafc; padding: 20px 15px; border-radius: 12px; text-align: center; width: 33%; border: 1px solid #f1f5f9;">
                                    <div style="font-size: 24px; margin-bottom: 10px;">📊</div>
                                    <div style="font-size: 12px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">Real-Time Visibility</div>
                                    <div style="font-size: 10px; color: #94a3b8;">Track operations in real time.</div>
                                </td>
                                <td style="background: #f8fafc; padding: 20px 15px; border-radius: 12px; text-align: center; width: 33%; border: 1px solid #f1f5f9;">
                                    <div style="font-size: 24px; margin-bottom: 10px;">🧠</div>
                                    <div style="font-size: 12px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">AI-Powered Insights</div>
                                    <div style="font-size: 10px; color: #94a3b8;">Smart predictions & actions.</div>
                                </td>
                                <td style="background: #f8fafc; padding: 20px 15px; border-radius: 12px; text-align: center; width: 33%; border: 1px solid #f1f5f9;">
                                    <div style="font-size: 24px; margin-bottom: 10px;">🔔</div>
                                    <div style="font-size: 12px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">Proactive Alerts</div>
                                    <div style="font-size: 10px; color: #94a3b8;">Stay ahead with instant notifications.</div>
                                </td>
                            </tr>
                        </table>
                    </div>

                    <a href="https://nexusflow-dashboard.vercel.app" style="display: inline-block; background: #00d2ff; color: white; padding: 18px 40px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 16px; box-shadow: 0 10px 15px -3px rgba(0, 210, 255, 0.3);">Login to Your Account &nbsp; →</a>
                </div>

                <!-- Footer -->
                <div style="background: #020617; padding: 40px; text-align: left; color: white;">
                    <table style="width: 100%;">
                        <tr>
                            <td>
                                <div style="display: flex; align-items: center; margin-bottom: 16px;">
                                    <div style="width: 24px; height: 24px; background: #00d2ff; border-radius: 6px; margin-right: 10px; display: inline-block; vertical-align: middle;"></div>
                                    <span style="font-size: 14px; font-weight: 700; vertical-align: middle;">NEXUSFLOW</span>
                                </div>
                                <p style="color: #94a3b8; font-size: 13px; margin: 0;">We're excited to have you on board.<br/>Let's build the future of supply chains, together.</p>
                            </td>
                            <td style="text-align: right; vertical-align: top;">
                                <div style="color: #94a3b8; font-size: 12px; margin-bottom: 10px;">Follow us</div>
                                <div style="display: inline-block; margin-left: 10px; color: white; text-decoration: none; font-size: 18px;">in</div>
                                <div style="display: inline-block; margin-left: 10px; color: white; text-decoration: none; font-size: 18px;">𝕏</div>
                                <div style="display: inline-block; margin-left: 10px; color: white; text-decoration: none; font-size: 18px;">▶</div>
                            </td>
                        </tr>
                    </table>
                    <div style="border-top: 1px solid #1e293b; margin-top: 30px; padding-top: 20px; text-align: center; color: #475569; font-size: 12px;">
                        &copy; 2025 NexusFlow. All rights reserved.
                    </div>
                </div>
            </div>
        </body>
        </html>
        """

        payload = {
            "from": RESEND_FROM,
            "to": [to_email],
            "subject": subject,
            "text": body,
            "html": html_content
        }
        headers = {
            "Authorization": f"Bearer {RESEND_API_KEY}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(RESEND_URL, json=payload, headers=headers)
            if response.status_code in [200, 201]:
                print(f"✅ Resend Email Sent successfully to {to_email}")
                return True
            else:
                print(f"❌ Resend API Error: {response.status_code} - {response.text}")
                if response.status_code == 403:
                    print("💡 Note: In Resend Sandbox mode, you can only send emails to your own registered email address.")
                return False
    except Exception as e:
        print(f"💥 Error calling Resend API: {e}")
        return False

async def send_n8n_event(event_type: str, data: dict):
    """
    Sends a structured event to an n8n webhook for advanced automation.
    """
    if not N8N_WEBHOOK_URL:
        print(f"[N8N SIMULATION]: No webhook URL found. Event '{event_type}' would be sent.")
        return False
    
    payload = {
        "event": event_type,
        "timestamp": data.get("detected_at") or data.get("created_at"),
        "source": "NexusFlow-Backend",
        "data": data
    }
    
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(N8N_WEBHOOK_URL, json=payload)
            if response.status_code in [200, 201]:
                print(f"n8n Workflow Triggered: {event_type}")
                return True
            else:
                print(f"n8n Webhook returned error: {response.status_code}")
                return False
    except Exception as e:
        print(f"Error triggering n8n: {e}")
        return False

async def send_whatsapp_alert(phone: str, message: str):
    """
    Sends a WhatsApp message using CallMeBot (Free API).
    """
    if not CALLMEBOT_API_KEY:
        print(f"[SIMULATED WHATSAPP to {phone}]: {message}")
        return False
    
    # Clean phone number (remove +)
    clean_phone = phone.replace("+", "").replace(" ", "")
    url = f"https://api.callmebot.com/whatsapp.php?phone={clean_phone}&text={message}&apikey={CALLMEBOT_API_KEY}"
    
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(url)
            if response.status_code == 200:
                print(f"WhatsApp Alert Sent to {phone}")
                return True
            else:
                print(f"Failed to send WhatsApp: {response.text}")
                return False
    except Exception as e:
        print(f"Error sending WhatsApp: {e}")
        return False

def send_sms_alert(phone: str, message: str):
    """
    Sends a simulated SMS alert. 
    (Truly free & unlimited SMS APIs are rare, so we simulate this or use an email-to-sms gateway if configured)
    """
    print(f"--- [FREE SMS ALERT] ---")
    print(f"TO: {phone}")
    print(f"MESSAGE: {message}")
    print(f"-------------------------")
    
    # Optional: If you have an Android phone, you could use an app to bridge SMS, 
    # but for this simple version, we log it.
    return True

async def notify_all_parties(ship_id: str, event_type: str, details: str, parties: dict):
    """
    parties: {'owner': '+123...', 'receiver': '+123...', 'sender': '+123...'}
    """
    alert_msg = f"🚢 NexusFlow Alert: Ship {ship_id}\nRoute Change: {event_type}\nReason: {details}\nStatus: Monitoring"
    
    # Trigger n8n Automation
    await send_n8n_event("DISRUPTION_ALERT", {
        "ship_id": ship_id,
        "type": event_type,
        "details": details,
        "parties": parties
    })

    # Send notifications concurrently
    tasks = []
    for role, phone in parties.items():
        if not phone: continue
        
        # Send WhatsApp
        tasks.append(send_whatsapp_alert(phone, alert_msg))
    
    if tasks:
        await asyncio.gather(*tasks)
