export type AIProvider = "stability" | "falai" | "gemini" | "openai";
export type UserTier = "free" | "starter" | "pro" | "business";

export interface GenerateImageParams {
  prompt: string;
  negativePrompt?: string;
  imageBase64: string; // reference photo as base64
  provider: AIProvider;
}

export interface GenerateImageResult {
  imageUrl: string;
  provider: AIProvider;
}

// Route users to providers based on tier
export function resolveProvider(tier: UserTier, preferredProvider?: AIProvider): AIProvider {
  if (preferredProvider) return preferredProvider;
  const tierMap: Record<UserTier, AIProvider> = {
    free: "stability",
    starter: "stability",
    pro: "gemini",
    business: "openai",
  };
  return tierMap[tier];
}

export async function generateImage(params: GenerateImageParams): Promise<GenerateImageResult> {
  switch (params.provider) {
    case "stability":
      return generateWithStability(params);
    case "gemini":
      return generateWithGemini(params);
    case "openai":
      return generateWithOpenAI(params);
    default:
      return generateWithStability(params);
  }
}

async function generateWithStability(params: GenerateImageParams): Promise<GenerateImageResult> {
  const formData = new FormData();

  const imageBytes = Buffer.from(params.imageBase64, "base64");
  const imageBlob = new Blob([imageBytes], { type: "image/png" });

  formData.append("image", imageBlob, "reference.png");
  formData.append("mode", "image-to-image");
  formData.append("prompt", params.prompt);
  if (params.negativePrompt) {
    formData.append("negative_prompt", params.negativePrompt);
  }
  formData.append("output_format", "jpeg");
  formData.append("strength", "0.75");

  const response = await fetch(
    "https://api.stability.ai/v2beta/stable-image/generate/sd3",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${process.env.STABILITY_API_KEY}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Stability AI error (${response.status}): ${error}`);
  }

  const data = await response.json();
  const base64Image = data.image;

  return {
    imageUrl: `data:image/jpeg;base64,${base64Image}`,
    provider: "stability",
  };
}

async function generateWithGemini(params: GenerateImageParams): Promise<GenerateImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: params.imageBase64,
                },
              },
              {
                text: `${params.prompt}. Use the person in the reference image as the subject. ${params.negativePrompt ? `Avoid: ${params.negativePrompt}` : ""}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini error (${response.status}): ${error}`);
  }

  const data = await response.json();
  const part = data?.candidates?.[0]?.content?.parts?.find(
    (p: { inlineData?: { mimeType: string; data: string } }) => p.inlineData
  );

  if (!part?.inlineData?.data) {
    throw new Error("Gemini returned no image in response");
  }

  return {
    imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
    provider: "gemini",
  };
}

async function generateWithOpenAI(params: GenerateImageParams): Promise<GenerateImageResult> {
  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: (() => {
      const fd = new FormData();
      const imageBytes = Buffer.from(params.imageBase64, "base64");
      fd.append("image", new Blob([imageBytes], { type: "image/png" }), "image.png");
      fd.append("prompt", params.prompt);
      fd.append("n", "1");
      fd.append("size", "1024x1024");
      fd.append("response_format", "url");
      return fd;
    })(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI error: ${error}`);
  }

  const data = await response.json();
  return {
    imageUrl: data.data[0].url,
    provider: "openai",
  };
}
