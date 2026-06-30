import { ChannelService } from "./services/channel";
import { ReferralService } from "./services/referral";
import { RegistrationService } from "./services/registration";
import { ReferralRepository } from "./repositories/referral";
import { UserRepository } from "./repositories/user";

/** Handlerlarga uzatiladigan bog'liqliklar (Python workflow-data o'rnida). */
export interface Deps {
  users: UserRepository;
  referrals: ReferralRepository;
  registration: RegistrationService;
  channels: ChannelService;
  referral: ReferralService;
}
