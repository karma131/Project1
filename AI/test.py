from openai import OpenAI

client = OpenAI(api_key="sk-aYO3R_-jFnRs8YHqXQMGoV2h3qBT04_U")

try:
    res = client.responses.create(
        model="gpt-4o-mini",
        input="hello"
    )
    print("✅ API key works")
except Exception as e:
    print("❌ API key invalid:", e)