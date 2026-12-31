import { collaboratorService } from '@/services/collaborator.service';
import CollaboratorView from '@/features/client/customers/CollaboratorView';

export default async function Customers() {
  const data = await collaboratorService.getPublicCollaborators();
  return <CollaboratorView data={data} />;
}
