import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { setFor } from '../../lib/guest';

/**
 * /for/acme: a link made for one company. It remembers the name in this browser, then
 * the home screen, the letter, the export dialog and the cut all address that company.
 */
export default function ForCompany() {
  const { company } = useParams();
  const name = setFor(decodeURIComponent(company || ''));
  useEffect(() => { if (name) document.title = `Takes, for ${name}`; }, [name]);
  return <Navigate to="/" replace />;
}
