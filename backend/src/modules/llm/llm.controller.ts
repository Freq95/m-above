import { Controller, Post, Body } from '@nestjs/common';
import { LLMService } from './llm.service';

@Controller('llm')
export class LLMController {
  constructor(private readonly llmService: LLMService) {}

  @Post('query')
  async processQuery(@Body('query') query: string) {
    const request = await this.llmService.processNaturalLanguageQuery(query);
    return { request };
  }

  @Post('explain')
  async explainResults(@Body('results') results: any) {
    const explanation = await this.llmService.explainResults(results);
    return { explanation };
  }

  @Post('recommendations')
  async getRecommendations(@Body('results') results: any) {
    const recommendations = await this.llmService.generateRecommendations(results);
    return { recommendations };
  }
}

