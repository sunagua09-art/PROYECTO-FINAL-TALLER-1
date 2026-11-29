import { Component, inject, input, output, signal } from '@angular/core';
import { AreasListComponent } from '../../areas/areas-list.component';
import { RolesListComponent } from '../../roles/roles-list.component';
import { MenusListComponent } from '../../menus/menus-list.component';
import { AsignacionMenuProcesosComponent } from '../../asignacion-menu-procesos/asignacion-menu-procesos.component';
import { AsignacionMenusRolesComponent } from '../../asignacion-menus-roles/asignacion-menus-roles.component';
import { AsignacionRolesUsuariosComponent } from '../../asignacion-roles-usuarios/asignacion-roles-usuarios.component';
import { AutoresListComponent } from '../../autores/autores-list.component';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { PersonasListComponent } from '../../personas/personas-list.component';
import { EditorialesListComponent } from '../../editoriales/editoriales-list.component';
import { TiposListComponent } from '../../tipos/tipos-list.component';
import { TextosListComponent } from '../../textos/textos-list.component';
import { EjemplaresListComponent } from '../../ejemplares/ejemplares-list.component';
import { PrestamosListComponent } from '../../prestamos/prestamos-list.component';
import { DevolucionesListComponent } from '../../devoluciones/devoluciones-list.component';
import { AnulacionDevolucionesComponent } from '../../devoluciones/anulacion-devoluciones.component';
import { CatalogoDigitalComponent } from '../../catalogo-digital/catalogo-digital.component';
import { isLoanRegistrationProcess } from '../../../shared/data/menu.data';

@Component({
  selector: 'app-dashboard',
  imports: [AreasListComponent, RolesListComponent, MenusListComponent, AutoresListComponent, PersonasListComponent, EditorialesListComponent, TiposListComponent, TextosListComponent, EjemplaresListComponent, PrestamosListComponent, DevolucionesListComponent, AnulacionDevolucionesComponent, AsignacionMenuProcesosComponent, AsignacionMenusRolesComponent, AsignacionRolesUsuariosComponent, CatalogoDigitalComponent],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  readonly auth = inject(AuthService);
  readonly language = inject(LanguageService);

  readonly view = input('search');
  readonly processTitle = input('');
  shouldOpenLoanForm(): boolean { return isLoanRegistrationProcess('', this.processTitle()); }
  readonly viewChange = output<string>();
  readonly searchTerm = signal('');
  readonly searchSubmitted = signal(false);
}
