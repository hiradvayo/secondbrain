import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Every page, but not the API, Next.js internals or static files.
  matcher: "/((?!api|_next|.*\\..*).*)",
};
