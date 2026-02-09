
import { GoogleGenAI } from "@google/genai";
import { GenerationSettings, ModelType } from "../types";

export class GeminiService {
  private static async getAIInstance() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  static async generateImage(prompt: string, settings: GenerationSettings): Promise<string> {
    const ai = await this.getAIInstance();
    
    const config: any = {
      imageConfig: {
        aspectRatio: settings.aspectRatio,
      }
    };

    if (settings.model === 'gemini-3-pro-image-preview') {
      config.imageConfig.imageSize = settings.imageSize;
      if (settings.googleSearch) {
        config.tools = [{ googleSearch: {} }];
      }
    }

    try {
      const response = await ai.models.generateContent({
        model: settings.model,
        contents: {
          parts: [{ text: prompt }],
        },
        config,
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      throw new Error("No image data received from API");
    } catch (error: any) {
      if (error.message?.includes("Requested entity was not found")) {
        throw new Error("API_KEY_RESET");
      }
      throw error;
    }
  }

  static async editImage(
    prompt: string, 
    base64Image: string, 
    mimeType: string,
    settings: GenerationSettings
  ): Promise<string> {
    const ai = await this.getAIInstance();
    
    // Removing data prefix for the API
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    try {
      const response = await ai.models.generateContent({
        model: settings.model,
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      throw new Error("No edited image data received");
    } catch (error: any) {
      if (error.message?.includes("Requested entity was not found")) {
        throw new Error("API_KEY_RESET");
      }
      throw error;
    }
  }
}
