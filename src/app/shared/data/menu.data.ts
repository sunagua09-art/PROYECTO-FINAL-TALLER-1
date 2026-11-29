import type { NavigationRole } from '../../core/models/library.models';

export type LibraryView = 'home' | 'search' | 'people' | 'areas' | 'editorials' | 'types' | 'authors' | 'texts' | 'ejemplares' | 'prestamos' | 'devoluciones' | 'anulacion-devoluciones' | 'roles' | 'menus' | 'asignar-procesos-menu' | 'asignar-menus-rol' | 'asignar-roles-usuario' | 'process';

function normalize(value: string): string {
  return value.trim().toLowerCase().split(/[?#]/, 1)[0]
    .split('/').filter(Boolean).pop()
    ?.normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('_', '-').replace(/\s+/g, '-') ?? '';
}

const peopleAliases = [
  'people', 'person', 'persons', 'personas', 'users', 'user', 'usuarios',
  'gestion-personas', 'gestion-de-personas', 'gestion-usuarios', 'gestion-de-usuarios',
  'administrar-personas', 'administrar-usuarios', 'gestionar-personas', 'gestionar-usuarios', 'mantenimiento-usuarios',
  'manage-users', 'user-management', 'person-management', 'admin-users'
];

const loanRegistrationAliases = [
  'registrar-prestamo', 'registrar-prestamos', 'registro-prestamo',
  'registro-de-prestamo', 'nuevo-prestamo', 'register-loan', 'loan-registration'
];

export function isLoanRegistrationProcess(enlace: string, nombre = ''): boolean {
  return loanRegistrationAliases.includes(normalize(enlace)) || loanRegistrationAliases.includes(normalize(nombre));
}
export function isExtraCatalogProcess(enlace: string, nombre = ''): boolean {
  const aliases = new Set(['genres', 'generos-literarios', 'information', 'informacion', 'languages', 'idiomas', 'add-book', 'agregar-libro', 'agregar-libros']);
  return aliases.has(normalize(enlace)) || aliases.has(normalize(nombre));
}

export function processView(enlace: string, nombre = ''): LibraryView {
  const link = normalize(enlace);
  const label = normalize(nombre);
  if (['asignar-procesos-menu', 'asignar-procesos-a-menu', 'menu-process-assignment'].includes(link)
      || ['asignar-procesos-menu', 'asignar-procesos-a-menu', 'menu-process-assignment'].includes(label)) return 'asignar-procesos-menu';
  if (['asignar-roles-usuario', 'asignar-roles-a-usuario', 'user-role-assignment'].includes(link)
      || ['asignar-roles-usuario', 'asignar-roles-a-usuario', 'user-role-assignment'].includes(label)) return 'asignar-roles-usuario';
  if (['asignar-menus-rol', 'asignar-menus-a-rol', 'role-menu-assignment'].includes(link)
      || ['asignar-menus-rol', 'asignar-menus-a-rol', 'role-menu-assignment'].includes(label)) return 'asignar-menus-rol';
  if (peopleAliases.includes(link) || peopleAliases.includes(label)) return 'people';
  if (['areas', 'gestion-areas', 'gestion-de-areas', 'area-management'].includes(link)
      || ['areas', 'gestion-areas', 'gestion-de-areas', 'area-management'].includes(label)) return 'areas';
  if (['editoriales', 'editorial', 'gestion-editoriales', 'gestion-de-editoriales', 'editorial-management'].includes(link)
      || ['editoriales', 'editorial', 'gestion-editoriales', 'gestion-de-editoriales', 'editorial-management'].includes(label)) return 'editorials';
  if (['roles', 'rol', 'gestion-roles', 'gestion-de-roles', 'role-management'].includes(link)
      || ['roles', 'rol', 'gestion-roles', 'gestion-de-roles', 'role-management'].includes(label)) return 'roles';
  if (['menus', 'menu', 'gestion-menus', 'gestion-de-menus', 'menu-management'].includes(link)
      || ['menus', 'menu', 'gestion-menus', 'gestion-de-menus', 'menu-management'].includes(label)) return 'menus';
  if (['tipos', 'tipo', 'gestion-tipos', 'gestion-de-tipos', 'gestion-tipos-de-texto', 'gestion-de-tipos-de-texto', 'type-management', 'types']
      .includes(link)
      || ['tipos', 'tipo', 'gestion-tipos', 'gestion-de-tipos', 'gestion-tipos-de-texto', 'gestion-de-tipos-de-texto', 'type-management', 'types']
      .includes(label)) return 'types';
  if (['autores', 'autor', 'gestion-autores', 'gestion-de-autores', 'author-management', 'authors'].includes(link)
      || ['autores', 'autor', 'gestion-autores', 'gestion-de-autores', 'author-management', 'authors'].includes(label)) return 'authors';
  if (['textos', 'texto', 'libro', 'libros', 'gestion-textos', 'gestion-de-textos', 'gestion-libros', 'gestion-de-libros', 'text-management', 'book-management', 'texts', 'books'].includes(link)
      || ['textos', 'texto', 'libro', 'libros', 'gestion-textos', 'gestion-de-textos', 'gestion-libros', 'gestion-de-libros', 'text-management', 'book-management', 'texts', 'books'].includes(label)) return 'texts';
  if (['ejemplares', 'inventario', 'inventario-de-ejemplares', 'gestion-ejemplares', 'gestion-de-ejemplares', 'copies', 'inventory'].includes(link)
      || ['ejemplares', 'inventario', 'inventario-de-ejemplares', 'gestion-ejemplares', 'gestion-de-ejemplares', 'copies', 'inventory'].includes(label)) return 'ejemplares';
  if (isLoanRegistrationProcess(enlace, nombre)) return 'prestamos';
  if (['prestamos', 'prestamo', 'gestion-prestamos', 'gestion-de-prestamos', 'prestamos-de-ejemplares', 'loan-management', 'loans'].includes(link)
      || ['prestamos', 'prestamo', 'gestion-prestamos', 'gestion-de-prestamos', 'prestamos-de-ejemplares', 'loan-management', 'loans'].includes(label)) return 'prestamos';
  if (['devoluciones', 'devolucion', 'gestion-devoluciones', 'gestion-de-devoluciones', 'return-management', 'returns'].includes(link)
      || ['devoluciones', 'devolucion', 'gestion-devoluciones', 'gestion-de-devoluciones', 'return-management', 'returns'].includes(label)) return 'devoluciones';
  if (['anulacion-devoluciones', 'anulacion-de-devoluciones', 'anular-devoluciones', 'anulacion-devolucion', 'annul-returns'].includes(link)
      || ['anulacion-devoluciones', 'anulacion-de-devoluciones', 'anular-devoluciones', 'anulacion-devolucion', 'annul-returns'].includes(label)) return 'anulacion-devoluciones';
  if (['search', 'buscar-libros'].includes(link)) return 'search';
  return 'process';
}

export function processLabelKey(enlace: string, nombre = ''): string | null {
  switch (processView(enlace, nombre)) {
    case 'search': return 'searchBooks';
    case 'people': return 'peopleManagement';
    case 'areas': return 'areaManagement';
    case 'editorials': return 'editorialManagement';
    case 'roles': return 'roleManagement';
    case 'menus': return 'menuManagement';
    case 'asignar-procesos-menu': return 'menuProcessAssignment';
    case 'asignar-menus-rol': return 'roleMenuAssignment';
    case 'asignar-roles-usuario': return 'userRoleAssignment';
    case 'types': return 'typeManagement';
    case 'authors': return 'authorManagement';
    case 'texts': return 'textManagement';
    case 'ejemplares': return 'copyManagement';
    case 'prestamos': return 'loansManagement';
    case 'devoluciones': return 'returnsManagement';
    case 'anulacion-devoluciones': return 'returnsAnnulment';
    default: return null;
  }
}

export function menuLabelKey(nombre: string): string | null {
  const label = normalize(nombre);
  if (label === 'consultas') return 'consultations';
  if (label === 'administracion') return 'administration';
  if (label === 'catalogo') return 'catalog';
  return null;
}

export function roleLabelKey(role: NavigationRole): string | null {
  const name = normalize(role.nombre);
  if (name === 'administrador') return 'administrator';
  if (name === 'bibliotecario') return 'librarian';
  return null;
}
