import { Role } from '../enum/roles.enum';

export interface RequestWithUser {
  user?: {
    role?: Role | Role[] | string | string[];
    roles?: Role | Role[] | string | string[];
  };
}
