// Presentation/route guards receive roles only from the authenticated profiles row.
// Every privileged database operation independently checks the current database role.
export function isAdminRole(role?:string){return role==="admin"||role==="super_admin";}
export function isSuperAdminRole(role?:string){return role==="super_admin";}
