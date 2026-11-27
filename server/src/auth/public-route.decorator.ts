import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_ROUTE = 'isPublicRoute';

// Every route needs a session by default. A route is open only if it says so,
// so a new route that forgets about authentication stays protected.
export const PublicRoute = () => SetMetadata(IS_PUBLIC_ROUTE, true);
