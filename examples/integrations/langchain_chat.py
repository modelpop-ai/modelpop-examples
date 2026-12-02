"""LangChain ChatOpenAI integration with ModelPop AI (https://modelpop.dev/v1)."""
import os
from langchain_openai import ChatOpenAI

llm = ChatOpenAI(
    model="gpt-6.2-astra",
    api_key=os.environ["MODELPOP_API_KEY"],
    base_url="https://modelpop.dev/v1",
    temperature=0.2,
)

if __name__ == "__main__":
    resp = llm.invoke("List 3 advantages of a unified pay-as-you-go multi-modal AI API gateway.")
    print(resp.content)
