import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui.jsx';

export default function NotFound() {
  return <div className="card"><EmptyState title="Page not found" text="That address doesn't exist." action={<Link className="btn-primary" to="/">Back to tournaments</Link>} /></div>;
}
