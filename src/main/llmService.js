import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

export class LLMService {
  /**
   * 生成回复内容
   * @param {string} message 对方发来的消息
   * @param {string} contactName 对方的名字/备注
   * @param {object} config 全局配置
   * @returns {Promise<string>} AI 生成的回复字符串
   */
  static async generateReply(message, contactName, config) {
    if (!config.apiKey) {
      console.error('[LLMService] API Key 未配置。');
      return '【系统提示：API Key 未配置，无法自动回复】';
    }

    // 查找该联系人的独立配置，如果没有，则使用默认的兜底 Prompt
    const contactConfig = config.contacts.find((c) => c.id === contactName);
    
    // 基于 Memory Palace 架构组装的高级 Prompt
    let systemPrompt = contactConfig?.prompt || '你是一个有用的智能助手，请简明扼要地回复我的消息。';
    
    if (contactConfig && contactConfig.relationship) {
      const rel = contactConfig.relationship;
      systemPrompt += `\n\n【记忆与边界控制 (Memory & Boundary Guard)】\n`;
      if (rel.relationship_state) systemPrompt += `- 当前关系状态: ${rel.relationship_state}\n`;
      if (rel.tone_boundary) systemPrompt += `- 语气边界控制: ${rel.tone_boundary}\n`;
      systemPrompt += `请严格遵守上述关系状态和语气边界来生成回复。`;
    }

    const temperature = typeof config.temperature === 'number' ? Math.min(Math.max(config.temperature, 0), 1.5) : 0.7;

    try {
      if (config.apiProvider === 'openai') {
        const openaiConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          openaiConfig.baseURL = config.apiUrl;
        }
        const openai = new OpenAI(openaiConfig);
        
        const response = await openai.chat.completions.create({
          model: config.modelName || 'gpt-4o',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message }
          ],
          temperature: temperature,
        });

        return response.choices[0].message.content || '';
      } 
      
      if (config.apiProvider === 'anthropic') {
        const anthropicConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          anthropicConfig.baseURL = config.apiUrl;
        }
        const anthropic = new Anthropic(anthropicConfig);
        
        const response = await anthropic.messages.create({
          model: config.modelName || 'claude-3-5-sonnet-20240620',
          system: systemPrompt,
          messages: [
            { role: 'user', content: message }
          ],
          max_tokens: 1024,
          temperature: temperature,
        });

        const textBlock = response.content.find(block => block.type === 'text');
        return textBlock && textBlock.type === 'text' ? textBlock.text : '';
      }
    } catch (error) {
      console.error('[LLMService] 大模型调用失败:', error);
      return `【系统提示：大模型调用失败 - ${error.message}】`;
    }

    return '【系统提示：不支持的模型服务商】';
  }

  static async extractMemory(chatHistory, contactName, config) {
    if (!config.apiKey) {
      console.error('[LLMService] API Key 未配置，跳过记忆提取。');
      return null;
    }

    const extractionPrompt = `你是一个专业的心理学和记忆提取专家。
请分析下面提供的我和【${contactName}】的最新聊天记录。
你需要提取出有价值的记忆片段（Episodic Memories），并更新我们之间的关系状态（Relationship State）和边界控制（Tone Boundary）。

重要指示 (Write Guard 分级)：
你需要为每个提取出的记忆片段分配一个敏感级别 (level)：
- Level 1 (客观事实)：对方换了工作、买了新车、昨天加班等纯客观事件。
- Level 2 (主观/敏感/隐私/情感)：对方的情感变化暗示、对我态度的转变、涉及疾病/财务等隐私、或者对未来的暧昧推测。

请严格返回合法的 JSON 格式，结构如下：
{
  "relationshipState": "一句话概括当前关系状态",
  "toneBoundary": "一句话概括回复时的语气边界",
  "memories": [
    {
      "summary": "记忆摘要描述",
      "importance": 0.8, // 0.0 - 1.0 之间的重要性评分
      "emotionalTone": "友好/生气/平淡等",
      "level": 1 // 或 2
    }
  ]
}

聊天记录如下：
----------------
${chatHistory}
----------------
`;

    try {
      let resultText = '';
      if (config.apiProvider === 'openai') {
        const openaiConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          openaiConfig.baseURL = config.apiUrl;
        }
        const openai = new OpenAI(openaiConfig);
        
        const response = await openai.chat.completions.create({
          model: config.modelName || 'gpt-4o',
          messages: [
            { role: 'user', content: extractionPrompt }
          ],
          temperature: 0.2,
          response_format: { type: "json_object" }
        });

        resultText = response.choices[0].message.content || '';
      } else if (config.apiProvider === 'anthropic') {
        const anthropicConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          anthropicConfig.baseURL = config.apiUrl;
        }
        const anthropic = new Anthropic(anthropicConfig);
        
        const response = await anthropic.messages.create({
          model: config.modelName || 'claude-3-5-sonnet-20240620',
          messages: [
            { role: 'user', content: extractionPrompt + '\n请务必只输出 JSON，不要输出任何其他文本。' }
          ],
          max_tokens: 1024,
          temperature: 0.2,
        });

        const textBlock = response.content.find(block => block.type === 'text');
        resultText = textBlock && textBlock.type === 'text' ? textBlock.text : '';
      }

      let cleanedText = resultText.trim();
      if (cleanedText.startsWith('\`\`\`json')) {
        cleanedText = cleanedText.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
      } else if (cleanedText.startsWith('\`\`\`')) {
        cleanedText = cleanedText.replace(/^\`\`\`/, '').replace(/\`\`\`$/, '').trim();
      }

      const parsed = JSON.parse(cleanedText);
      return parsed;
    } catch (error) {
      console.error('[LLMService] 记忆提取失败:', error);
      return null;
    }
  }

  /**
   * 分析历史聊天记录并生成关系状态与边界控制
   * @param {string} chatHistory 聊天记录文本内容
   * @param {string} contactName 联系人名称
   * @param {object} config 全局配置
   * @returns {Promise<{ relationshipState: string, toneBoundary: string }>} 分析结果
   */
  static async analyzeChatHistory(chatHistory, contactName, config) {
    if (!config.apiKey) {
      throw new Error('API Key 未配置，无法进行分析。');
    }

    // 防止超大文件爆 token，简单截断最后 20000 个字符
    const truncatedHistory = chatHistory.length > 20000 ? chatHistory.slice(-20000) : chatHistory;

    const analysisPrompt = `你是一个顶级的心理学和人际沟通分析专家。
请分析下面提供的我和【${contactName}】的历史聊天记录。
根据双方的对话内容、语气、频率、口头禅等，深度提炼出以下两点：
1. **关系状态 (Relationship State)**：我们之间是什么关系？是普通同事、好哥们、上下级、情侣、暧昧对象，还是陌生人？用一句精准、高度概括的话来描述（不要超过20个字）。
2. **边界控制 (Tone Boundary)**：如果我要开发一个AI来模仿我自动回复他，AI需要注意什么绝对不能跨越的红线？我平时跟他说话的风格是什么？有哪些口头禅？有哪些不能聊的话题？请用一句指令性的话概括（不要超过50个字）。

要求：
- 请严格返回合法的 JSON 格式。
- JSON 结构为：{"relationshipState": "你的分析结果", "toneBoundary": "你的分析结果"}
- 不要输出任何 Markdown 代码块包裹，也不要输出任何解释性废话，直接输出 JSON 字符串。

聊天记录如下：
----------------
${truncatedHistory}
----------------
`;

    try {
      let resultText = '';
      if (config.apiProvider === 'openai') {
        const openaiConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          openaiConfig.baseURL = config.apiUrl;
        }
        const openai = new OpenAI(openaiConfig);
        
        const response = await openai.chat.completions.create({
          model: config.modelName || 'gpt-4o',
          messages: [
            { role: 'user', content: analysisPrompt }
          ],
          temperature: 0.3, // 分析任务需要稳定和严谨
        });

        resultText = response.choices[0].message.content || '';
      } else if (config.apiProvider === 'anthropic') {
        const anthropicConfig = { apiKey: config.apiKey };
        if (config.apiUrl && config.apiUrl.trim() !== '') {
          anthropicConfig.baseURL = config.apiUrl;
        }
        const anthropic = new Anthropic(anthropicConfig);
        
        const response = await anthropic.messages.create({
          model: config.modelName || 'claude-3-5-sonnet-20240620',
          messages: [
            { role: 'user', content: analysisPrompt }
          ],
          max_tokens: 1024,
          temperature: 0.3,
        });

        const textBlock = response.content.find(block => block.type === 'text');
        resultText = textBlock && textBlock.type === 'text' ? textBlock.text : '';
      }

      // 尝试清理和解析 JSON
      let cleanedText = resultText.trim();
      if (cleanedText.startsWith('\`\`\`json')) {
        cleanedText = cleanedText.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
      } else if (cleanedText.startsWith('\`\`\`')) {
        cleanedText = cleanedText.replace(/^\`\`\`/, '').replace(/\`\`\`$/, '').trim();
      }

      const parsed = JSON.parse(cleanedText);
      return {
        relationshipState: parsed.relationshipState || '未知关系',
        toneBoundary: parsed.toneBoundary || '保持自然得体',
      };
    } catch (error) {
      console.error('[LLMService] 智能语料分析失败:', error);
      throw new Error(`智能分析失败: ${error.message}`);
    }
  }
}
