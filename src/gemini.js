import Bytez from "bytez.js";

const sdk = new Bytez(import.meta.env.VITE_BYTEZ_API_KEY);
const model = sdk.model("deepseek-ai/DeepSeek-R1-Distill-Qwen-7B");

export async function askGemini(prompt, systemPrompt = "") {
  try {
    const { error, output } = await model.run([
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt }
    ]);

    console.log("RAW OUTPUT:", JSON.stringify(output));
    console.log("RAW ERROR:", JSON.stringify(error));

    if (error) {
      console.error("Bytez error:", error);
      return "Something went wrong. Please try again.";
    }

    const raw = output?.content || "No response";
    const clean = raw.includes("</think>")
      ? raw.split("</think>")[1].trim()
      : raw.trim();
    return clean;

  } catch (err) {
    console.error("Caught error:", err);
    return "Something went wrong. Please try again.";
  }
}