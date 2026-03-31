const { HfInference } = require('@huggingface/inference');
const config = require('../config');
const logger = require('../utils/logger');

const hf = new HfInference(config.huggingfaceApiKey);

class DesignService {
  async generateDesign(idea) {
    logger.info('Generating design for:', idea);

    const prompt = `You are a senior software architect. A user wants to build the following app:

"${idea}"

Return ONLY a valid JSON object. No markdown, no code fences, no explanation before or after — raw JSON only.

{
  "architecture": "One paragraph describing the overall high-level architecture",
  "services": ["Service 1", "Service 2"],
  "techStack": {
    "frontend": ["Tech 1", "Tech 2"],
    "backend": ["Tech 1", "Tech 2"],
    "database": ["Tech 1", "Tech 2"],
    "infrastructure": ["Tech 1", "Tech 2"]
  },
  "database": [
    {
      "name": "TableName",
      "columns": ["col1", "col2", "col3", "col4"],
      "rows": [
        ["val1", "val2", "val3", "val4"],
        ["val1", "val2", "val3", "val4"],
        ["val1", "val2", "val3", "val4"]
      ]
    }
  ],
  "apis": ["METHOD /path - description"],
  "workflows": [
    {
      "name": "Feature Name",
      "description": "One sentence explaining what this flow covers",
      "diagram": "flowchart TD\\n    A(['Start']) --> B['Step']\\n    B --> C{'Decision?'}\\n    C -->|Yes| D['Success']\\n    C -->|No| E['Error']\\n    E --> B"
    }
  ],
  "scaling": ["Scaling strategy"],
  "security": ["Security recommendation"]
}

STRICT RULES for the workflows field:
1. Analyze the user idea and identify 3-5 distinct real features or user journeys (e.g. Registration, Checkout, Search, Profile Update, Password Reset). Do NOT use generic names like Feature1 or Step1.
2. For each feature create one workflow object.
3. Add one final workflow named exactly "Master Workflow" that combines all features into one end-to-end diagram.
4. Each diagram value must be a Mermaid flowchart string on a single line with \\n between statements.
5. Use single quotes for ALL node labels — never double quotes inside a diagram string. Example: A['Label'] not A["Label"].
6. Every workflow must include at least one decision node using curly braces: C{'Question?'}
7. Use these node shapes: ([label]) for Start/End, ['label'] for process steps, {'label?'} for decisions, (['label']) for sub-processes.
8. Label every edge leaving a decision node: C -->|Yes| D or C -->|No| E
9. Keep each diagram to 8-14 nodes. Realistic, not trivial.

Other field rules:
- services: 4-6 components
- techStack: 2-4 items per category, best fit for this specific app
- database: 4-6 tables, 4-5 columns each, exactly 3 sample rows
- apis: 6-10 endpoints
- scaling: 4-6 concrete strategies
- security: 4-6 concrete recommendations
- All values specific to this app's domain

Output raw JSON only — absolutely no text outside the JSON object.`;

    const response = await hf.chatCompletion({
      model: 'Qwen/Qwen2.5-7B-Instruct',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 3500,
      temperature: 0.4,
    });

    const text = response.choices[0].message.content || '';

    // Strip optional markdown code fences
    let jsonText = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

    // If the model wrapped the JSON in prose, extract the first {...} block
    if (!jsonText.startsWith('{')) {
      const match = jsonText.match(/\{[\s\S]*\}/);
      if (match) jsonText = match[0];
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      logger.error('Failed to parse HuggingFace response:', text);
      throw new Error('Failed to parse design response from AI');
    }

    // Sanitise each workflow diagram:
    //   • Ensure actual newlines are replaced with \n so the string stays on one line
    //   • Strip any stray double-quotes inside the diagram that would break Mermaid
    //   • Verify the diagram starts with 'flowchart' — drop it if not
    if (Array.isArray(parsed.workflows)) {
      parsed.workflows = parsed.workflows
        .map(w => {
          if (!w || typeof w.diagram !== 'string') return null;
          const cleaned = w.diagram
            .replace(/\r\n|\r/g, '\n')   // normalise line endings
            .replace(/\\n/g, '\n')        // unescape literal \n sequences from the model
            .trim();
          // Drop workflows whose diagram is not valid Mermaid
          if (!cleaned.startsWith('flowchart') && !cleaned.startsWith('graph')) return null;
          return { ...w, diagram: cleaned };
        })
        .filter(Boolean);
    }

    return parsed;
  }

  async chatWithDesign(design, history, message) {
    logger.info('Processing follow-up chat message');

    const designSummary = `
App idea: ${design.idea || 'Unknown'}
Architecture: ${design.result.architecture}
Services: ${(design.result.services || []).join(', ')}
Tech stack: ${JSON.stringify(design.result.techStack || {})}
APIs: ${(design.result.apis || []).slice(0, 6).join(' | ')}
Scaling strategies: ${(design.result.scaling || []).join(', ')}
Security recommendations: ${(design.result.security || []).join(', ')}
`.trim();

    const systemPrompt = `You are an expert software architect and mentor. You have already generated the following system design for the user:

${designSummary}

Answer the user's follow-up questions about this design clearly and concisely. Stay focused on this specific design context. Use plain text — no markdown headers, no bullet symbols, just clear sentences. Keep answers under 150 words.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    const response = await hf.chatCompletion({
      model: 'Qwen/Qwen2.5-7B-Instruct',
      messages,
      max_tokens: 300,
      temperature: 0.5,
    });

    return (response.choices[0].message.content || '').trim();
  }

  async criticizeDesign(design) {
    logger.info('Criticizing design');

    const designSummary = `
App idea: ${design.idea || 'Unknown'}
Architecture: ${design.result.architecture}
Services: ${(design.result.services || []).join(', ')}
Tech stack: ${JSON.stringify(design.result.techStack || {})}
APIs: ${(design.result.apis || []).slice(0, 6).join(' | ')}
Scaling strategies: ${(design.result.scaling || []).join(', ')}
Security recommendations: ${(design.result.security || []).join(', ')}
`.trim();

    const prompt = `You are a world-class systems architect and cost-optimization expert. Review the following system design.
Identify 3-5 points covering:
1. Critical weaknesses or single points of failure.
2. Potential scaling bottlenecks.
3. Cost-saving opportunities (e.g., suggesting free-tier alternatives for expensive-sounding components).

${designSummary}

Return ONLY a valid JSON array of strings. Each string should be one concise insight (max 20 words).
Example: ["Single database instance is a point of failure", "Use Upstash Redis for a serverless free-tier cache"]
Raw JSON only, no markdown.`;

    const response = await hf.chatCompletion({
      model: 'Qwen/Qwen2.5-7B-Instruct',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      temperature: 0.3,
    });

    const text = response.choices[0].message.content || '';
    let jsonText = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    
    try {
      return JSON.parse(jsonText);
    } catch {
      logger.error('Failed to parse critic response:', text);
      return ["Could not generate critique at this time."];
    }
  }
}

module.exports = new DesignService();
