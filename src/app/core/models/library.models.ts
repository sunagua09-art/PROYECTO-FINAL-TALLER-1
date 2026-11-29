export interface Persona {
  codper: number;
  nombre: string;
  ap: string;
  am: string | null;
  genero: string;
  estado: number;
  tipoper: string;
  foto?: string;
}

export interface AuthResponse {
  persona: Persona;
  token: string;
  fecha: string;
}

export interface Credentials {
  login: string;
  passwd: string;
}

export interface NavigationRole {
  codr: number;
  nombre: string;
}

export interface RoleRecord {
  codr: number;
  nombre: string;
  estado: number;
}

export interface RolePayload {
  nombre: string;
}

export interface MenuRecord {
  codm: number;
  nombre: string;
  estado: number;
}

export interface MenuPayload {
  nombre: string;
}

export type RolMenuAsignacionFiltro = 'todos' | 'asignados' | 'no-asignados';

export interface RolMenuAsignacionRecord {
  codm: number;
  nombre: string;
  asignado: boolean;
}

export type RolUsuarioAsignacionFiltro = 'todos' | 'asignados' | 'no-asignados';

export interface AsignacionUsuarioRecord {
  login: string;
  codper: number;
  nombre: string;
  ap: string | null;
  am: string | null;
}

export interface RolUsuarioAsignacionRecord {
  codr: number;
  nombre: string;
  asignado: boolean;
}

export type MenuProcesoAsignacionFiltro = 'todos' | 'asignados' | 'no-asignados';

export interface MenuProcesoAsignacionRecord {
  codp: number;
  nombre: string;
  enlace: string;
  asignado: boolean;
}

export interface NavigationMenu {
  codm: number;
  nombre: string;
}

export interface NavigationProcess {
  codp: number;
  nombre: string;
  enlace: string;
}

export interface NavigationMenuGroup extends NavigationMenu {
  procesos: NavigationProcess[];
}
export interface PersonaListado {
  codper: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  estado: number;
  tipoper: string;
  foto: string | null;
  telefonos: string[];
  login: string | null;
  estadoCuenta: number | null;
}

export interface AreaRecord {
  coda: number;
  nombre: string;
  estado: number;
}
export interface AreaPayload {
  nombre: string;
}

export interface EditorialRecord {
  code: number;
  nombre: string;
  estado: number;
}

export interface EditorialPayload {
  nombre: string;
}

export interface TipoRecord {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
}

export interface TipoPayload {
  nombre: string;
  sw: 0 | 1;
}

export interface AutorRecord {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
}

export interface AutorPayload {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: 'M' | 'F' | null;
}

export interface TextoAutor {
  coda: number;
  nombre: string;
}

export interface TextoTipo {
  codtipo: number;
  nombre: string;
  sw: number;
  docum: string | null;
}

export interface TextoRecord {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechaPub: string | null;
  coda: number;
  area: string;
  code: number;
  editorial: string;
  autores: TextoAutor[];
  tipos: TextoTipo[];
}

export interface TextoPayload {
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechaPub: string | null;
  coda: number;
  code: number;
  autores: number[];
  tipos: number[];
}

export interface EjemplarRecord {
  codinv: number;
  disponible: number;
  estado: number;
  codt: number;
  titulo: string;
  isbn: string | null;
  perResp: number;
  responsable: string;
  perAnula: number | null;
  anulador: string | null;
}

export interface EjemplarPayload {
  codt: number;
  disponible: 0 | 1;
}

export interface CatalogoDigitalOpcion { id: number; nombre: string; }
export interface CatalogoDigitalOpciones {
  areas: CatalogoDigitalOpcion[];
  editoriales: CatalogoDigitalOpcion[];
  tipos: CatalogoDigitalOpcion[];
}
export interface CatalogoDigitalResultado {
  codt: number; codtipo: number; titulo: string; autor: string; editorial: string;
  fecha: string | null; area: string; tipo: string; url: string;
}

export interface PageResponse<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
}
export interface PersonaDetalle extends PersonaListado {
  ci: number | null;
}

export interface PersonaPayload {
  ci: number | null;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  tipoper: string;
  foto: string | null;
  telefonos: string[];
}

export interface FotoResponse {
  foto: string;
}

export interface SaludoBackend {
  mensaje: string;
}

export interface AuthorValidationPayload { nombre: string; }
export interface AuthorValidationResponse { mensaje: string; }

export interface EstudiantePrestamo {
  ci: number;
  nombre: string;
}

export interface EjemplarDisponiblePrestamo {
  codinv: number;
  titulo: string;
  isbn: string | null;
}

export interface PrestamoRecord {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number;
  estudiante: string;
  login: string;
  totalEjemplares: number;
  prestados: number;
  devueltos: number;
}

export interface PrestamoEjemplar {
  codinv: number;
  titulo: string;
  estado: number;
  disponible: number;
}

export interface PrestamoDetalle {
  prestamo: PrestamoRecord;
  ejemplares: PrestamoEjemplar[];
}

export interface PrestamoPayload {
  ci: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: 1 | 2;
  codigosInventario: number[];
}

export interface DevolucionRecord {
  codd: number;
  fecha: string;
  estado: number;
  codp: number;
  estudiante: string;
  login: string;
  cantidad: number;
}

export interface DevolucionEjemplar {
  codinv: number;
  titulo: string;
}

export interface DevolucionDetalle {
  devolucion: DevolucionRecord;
  prestamo: PrestamoRecord;
  ejemplares: DevolucionEjemplar[];
}

