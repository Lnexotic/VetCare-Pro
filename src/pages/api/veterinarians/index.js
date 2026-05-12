// src/pages/api/veterinarians/index.js
import { json, requireAuth } from '../../../lib/apiHelpers.js';
import * as Vets from '../../../db/repositories/veterinarians.js';
import * as Users from '../../../db/repositories/users.js';

export const prerender = false;

export async function GET({ request }) {
    const { response } = requireAuth(request);
    if (response) return response;

    const vets = Vets.findAll();
    // Attach user info (name, email) to each vet
    const enriched = vets.map(vet => {
        const user = Users.findById(vet.user_id);
        return {
            ...vet,
            fullName: user?.full_name || '',
            email: user?.email || '',
        };
    });
    return json(enriched);
}
