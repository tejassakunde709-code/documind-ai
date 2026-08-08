from google import genai
from dotenv import load_dotenv
import os

load_dotenv()

client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

for m in client.models.list():
    actions = m.supported_actions or []
    if "embedContent" in actions:
        print("EMBEDDING MODEL:", m.name)
    if "generateContent" in actions:
        print("CHAT MODEL:      ", m.name)