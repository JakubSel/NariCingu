import { Navigate, useLocation } from 'react-router-dom';
import { redirectPath } from '../lib/routes';
import NotFound from '../pages/NotFound';

/** Redirects pre-restructure routes (old bookmarks and deep links) to their new location. */
export default function LegacyRedirect() {
  const { pathname, search } = useLocation();
  const to = redirectPath(pathname + search);
  return to ? <Navigate to={to} replace /> : <NotFound />;
}
