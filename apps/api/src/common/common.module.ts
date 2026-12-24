import { Global, Module } from "@nestjs/common";
import { AccountRateLimiter } from "./http/account-rate-limiter.js";
import { PROJECT_KEEP_ALIVE } from "./keep-alive/project-keep-alive.js";
import { SupabaseAuthKeepAlive } from "./keep-alive/supabase-auth-keep-alive.js";
import { AppLogger } from "./logging/app-logger.js";

@Global()
@Module({
  providers: [
    AppLogger,
    AccountRateLimiter,
    {
      provide: PROJECT_KEEP_ALIVE,
      useFactory: (logger: AppLogger) =>
        new SupabaseAuthKeepAlive(
          process.env.SUPABASE_URL ?? "",
          process.env.SUPABASE_ANON_KEY ?? "",
          logger,
        ),
      inject: [AppLogger],
    },
  ],
  exports: [AppLogger, AccountRateLimiter, PROJECT_KEEP_ALIVE],
})
export class CommonModule {}
