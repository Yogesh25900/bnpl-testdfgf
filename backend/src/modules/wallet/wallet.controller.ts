import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { TransactionScope, WalletService } from './wallet.service';
import {
  TopupRequestDto,
  WalletResponseDto,
  TopupInitiateResponseDto,
  WithdrawalRequestDto,
} from './wallet.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('wallet')
export class WalletController {
  constructor(private walletService: WalletService) {}

  /**
   * GET /wallet/balance
   * Get current wallet balance for authenticated user
   */
  @Get('balance')
  @UseGuards(JwtAuthGuard)
  async getBalance(@Request() req: any): Promise<WalletResponseDto> {
    return this.walletService.getWalletBalance(req.user.id || req.user.userId);
  }

  /**
   * POST /wallet/topup/initiate
   * Initiate eSewa payment for wallet top-up
   */
  @Post('topup/initiate')
  @UseGuards(JwtAuthGuard)
  async initiateTopup(
    @Request() req: any,
    @Body() dto: TopupRequestDto,
  ): Promise<TopupInitiateResponseDto> {
    return this.walletService.initiateTopup(req.user.id || req.user.userId, dto.amount);
  }

  /**
   * GET /wallet/topup/verify
   * Verify eSewa payment and update wallet
   * Query params: transaction_uuid, refId (from eSewa callback)
   */
  @Get('topup/verify')
  async verifyTopupPayment(
    @Query('transaction_uuid') transactionUuid: string,
    @Query('refId') refId: string,
  ): Promise<{ success: boolean; wallet: WalletResponseDto }> {
    if (!transactionUuid || !refId) {
      throw new BadRequestException('Missing transaction_uuid or refId');
    }

    const wallet = await this.walletService.handlePaymentCallback(transactionUuid, refId);
    return {
      success: true,
      wallet,
    };
  }

  /**
   * GET /wallet/transactions
   * Get transaction history for authenticated user
   */
  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  async getTransactionHistory(
    @Request() req: any,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('scope') scope?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    // Anything other than an explicit 'wallet' keeps the previous behaviour, so
    // existing callers are not broken by the new parameter.
    const parsedScope: TransactionScope = scope === 'wallet' ? 'wallet' : 'all';

    return this.walletService.getTransactionHistory(
      req.user.id || req.user.userId,
      parsedLimit,
      parsedOffset,
      parsedScope,
    );
  }

  /**
   * POST /wallet/withdrawals
   * Request a wallet withdrawal, deduct balance immediately and store a pending withdrawal record
   */
  @Post('withdrawals')
  @UseGuards(JwtAuthGuard)
  async requestWithdrawal(
    @Request() req: any,
    @Body() dto: WithdrawalRequestDto,
  ) {
    const userId = req.user.id || req.user.userId;
    return {
      success: true,
      data: await this.walletService.requestWithdrawal(userId, dto),
    };
  }

  /**
   * GET /wallet/withdrawals
   * List withdrawal requests for the authenticated user
   */
  @Get('withdrawals')
  @UseGuards(JwtAuthGuard)
  async getWithdrawalHistory(
    @Request() req: any,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;

    return this.walletService.getWithdrawalHistory(
      req.user.id || req.user.userId,
      parsedLimit,
      parsedOffset,
    );
  }
}
