const { getGeminiClient, getModelName } = require('../config/gemini');
const { sanitizeInput } = require('../utils/sanitize');

class GeminiService {
  constructor() {
    this.client = null;
    this.modelName = getModelName();
    this.ensureClient();
  }

  ensureClient() {
    try {
      if (!this.client) {
        this.client = getGeminiClient();
      }
    } catch (error) {
      console.error('Failed to initialize Gemini client:', error);
      this.client = null;
    }
  }

  async generate(prompt) {
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }

    return this.client.models.generateContent({
      model: this.modelName,
      contents: prompt,
    });
  }

  static extractText(response) {
    if (!response) {
      return '';
    }

    if (typeof response.text === 'string') {
      return response.text;
    }

    if (typeof response.response?.text === 'function') {
      return response.response.text();
    }

    const candidates =
      response.candidates ||
      response.response?.candidates ||
      response.output ||
      [];

    if (Array.isArray(candidates) && candidates.length > 0) {
      const candidate = candidates[0];
      const parts =
        candidate?.content?.parts ||
        candidate?.content ||
        candidate?.parts ||
        [];

      if (Array.isArray(parts)) {
        const textPart = parts.find((part) => typeof part.text === 'string');
        if (textPart) {
          return textPart.text;
        }
      }

      if (typeof candidate?.text === 'string') {
        return candidate.text;
      }
    }

    // Fallback: attempt JSON stringify
    try {
      return JSON.stringify(response);
    } catch (error) {
      return '';
    }
  }

  async checkGrammarAndStyle(text) {
    this.ensureClient();
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }
    const prompt = `Please check the following text for grammar and style errors. Provide specific suggestions for improvement. Format your response as JSON with "errors" (array of objects with "type", "message", "suggestion") and "overallScore" (0-100).

Text to check:
${sanitizeInput(text)}

Response format:
{
  "errors": [
    {
      "type": "grammar|style|spelling",
      "message": "Description of the issue",
      "suggestion": "Corrected version"
    }
  ],
  "overallScore": 85
}`;

    try {
      const response = await this.generate(prompt);
      const text = GeminiService.extractText(response);
      
      // Try to parse JSON from response
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // If JSON parsing fails, return formatted text
      }
      
      return {
        errors: [],
        overallScore: 80,
        rawResponse: text,
      };
    } catch (error) {
      console.error('Grammar check error:', error);
      throw new Error('Failed to check grammar. Please try again.');
    }
  }

  async enhanceText(text, options = {}) {
    this.ensureClient();
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }

    const { tone, clarity, readability } = options;
    let prompt = `Please enhance the following text to improve clarity, tone, and readability. Provide an improved version and explain the key changes made.

Text to enhance:
${sanitizeInput(text)}`;

    if (tone) {
      prompt += `\nDesired tone: ${tone}`;
    }

    prompt += `\n\nProvide your response as JSON with "enhancedText" and "changes" (array of change descriptions).`;

    try {
      const response = await this.generate(prompt);
      const text = GeminiService.extractText(response);
      
      // Try to parse JSON
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // If JSON parsing fails
      }
      
      return {
        enhancedText: text,
        changes: ['Text has been enhanced for better clarity and readability'],
      };
    } catch (error) {
      console.error('Text enhancement error:', error);
      throw new Error('Failed to enhance text. Please try again.');
    }
  }

  async summarizeText(text, maxLength = 200) {
    this.ensureClient();
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }

    const prompt = `Please provide a concise summary of the following text in approximately ${maxLength} words or less:

${sanitizeInput(text)}

Summary:`;

    try {
      const response = await this.generate(prompt);
      return {
        summary: GeminiService.extractText(response).trim(),
        originalLength: text.length,
      };
    } catch (error) {
      console.error('Summarization error:', error);
      throw new Error('Failed to summarize text. Please try again.');
    }
  }

  async autoComplete(text, context = '') {
    this.ensureClient();
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }

    const prompt = `Based on the following context and incomplete text, provide 3-5 short completion suggestions (each 1-2 sentences):

Context: ${sanitizeInput(context)}
Incomplete text: ${sanitizeInput(text)}

Provide completions as a JSON array: ["suggestion1", "suggestion2", ...]`;

    try {
      const response = await this.generate(prompt);
      const text = GeminiService.extractText(response);
      
      // Try to parse JSON array
      try {
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // If JSON parsing fails
      }
      
      // Fallback: split by lines and return first few
      const suggestions = text
        .split('\n')
        .filter(line => line.trim().length > 0)
        .slice(0, 5)
        .map(line => line.replace(/^\d+\.\s*/, '').trim());
      
      return suggestions.length > 0 ? suggestions : ['Continue writing...'];
    } catch (error) {
      console.error('Auto-complete error:', error);
      throw new Error('Failed to generate completions. Please try again.');
    }
  }

  async getSuggestions(text, type = 'general') {
    this.ensureClient();
    if (!this.client) {
      throw new Error('Gemini AI not available. Please check your API key.');
    }

    const prompts = {
      general: 'Provide general writing suggestions to improve this text',
      structure: 'Provide suggestions to improve the structure and organization',
      vocabulary: 'Suggest better word choices and vocabulary improvements',
      flow: 'Suggest improvements for better flow and transitions',
    };

    const prompt = `${prompts[type] || prompts.general}:

${sanitizeInput(text)}

Provide 3-5 specific, actionable suggestions as a JSON array: ["suggestion1", "suggestion2", ...]`;

    try {
      const response = await this.generate(prompt);
      const text = GeminiService.extractText(response);
      
      // Try to parse JSON array
      try {
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // If JSON parsing fails
      }
      
      // Fallback
      const suggestions = text
        .split('\n')
        .filter(line => line.trim().length > 0 && !line.match(/^[^a-zA-Z]/))
        .slice(0, 5)
        .map(line => line.replace(/^\d+\.\s*[-•]\s*/, '').trim());
      
      return suggestions.length > 0 ? suggestions : ['Consider adding more detail to support your main points'];
    } catch (error) {
      console.error('Get suggestions error:', error);
      throw new Error('Failed to get suggestions. Please try again.');
    }
  }
}

module.exports = new GeminiService();

