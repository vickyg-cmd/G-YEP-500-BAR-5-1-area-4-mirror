import { Controller, Delete, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Session, type CurrentSession } from '../auth/session.guard.js';
import { ApiSessionRequired } from '../openapi/api-responses.decorator.js';
import {
  AccountDeletedResponse,
  DataExportResponse,
} from './account.responses.js';
import { AccountService } from './account.service.js';

// Both routes only ever concern the user who owns the session.
@ApiTags('auth')
@ApiSessionRequired()
@Controller('auth/me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get('export')
  @Header('Content-Disposition', 'attachment; filename="area-data.json"')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({
    type: DataExportResponse,
    description: 'All the data of the user, without any secret',
  })
  exportData(@Session() session: CurrentSession) {
    return this.account.exportData(session.user);
  }

  @Delete()
  @ApiOkResponse({
    type: AccountDeletedResponse,
    description: 'The account and all its data are deleted',
  })
  deleteAccount(@Session() session: CurrentSession) {
    return this.account.deleteAccount(session.user.id);
  }
}
