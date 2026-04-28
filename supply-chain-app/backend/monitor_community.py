import os, time
from dotenv import dotenv_values

os.chdir(os.path.dirname(os.path.abspath(__file__)))
env_vars = dotenv_values(".env")
SUPABASE_URL = env_vars.get("SUPABASE_URL")
SUPABASE_KEY = env_vars.get("SUPABASE_KEY")

try:
    from supabase import create_client, Client
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    initial_count = supabase.table("community_members").select("count", count="exact").execute().count
    print(f"Waiting for new registrations... (Current count: {initial_count})")
    
    while True:
        current_data = supabase.table("community_members").select("*").order("joined_at", desc=True).limit(1).execute()
        current_count = supabase.table("community_members").select("count", count="exact").execute().count
        
        if current_count > initial_count:
            new_member = current_data.data[0]
            print("\n[SUCCESS] New Community Member detected in Supabase!")
            print(f"Name: {new_member['name']}")
            print(f"Email: {new_member['email']}")
            print(f"Role: {new_member['role']}")
            print(f"Transport: {new_member['transport_mode']}")
            print(f"Joined At: {new_member['joined_at']}")
            break
        
        time.sleep(2)
except Exception as e:
    print(f"Error: {e}")
