import requests

response = requests.post(
    "http://127.0.0.1:8000/api/chat",
    json={
        "question": "What is this document about?",
        "document_ids": ["59d9a375-b5ee-434f-83ba-c7d039af1470"],
        "conversation_id": None
    }
)

print(response.status_code)
print(response.json())