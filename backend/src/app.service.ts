import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      success: true,
      data: {
        message: 'Sajilo Kishta Backend is healthy',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
