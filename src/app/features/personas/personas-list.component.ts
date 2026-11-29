import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subscription } from 'rxjs';
import { FotoResponse, PageResponse, PersonaDetalle, PersonaListado, PersonaPayload } from '../../core/models/library.models';
import { PersonasService } from '../../core/services/personas.service';
import { LanguageService } from '../../core/services/language.service';

type PendingAction = 'save' | 'deactivate' | 'reactivate' | 'createAccount' | 'changePassword';

type PersonaForm = {
  ci: string;
  nombre: string;
  ap: string;
  am: string;
  genero: string;
  tipoper: string;
  foto: string | null;
  telefonos: string[];
};

const emptyForm = (): PersonaForm => ({
  ci: '', nombre: '', ap: '', am: '', genero: '', tipoper: '', foto: null, telefonos: ['']
});

@Component({
  selector: 'app-personas-list',
  imports: [FormsModule],
  templateUrl: './personas-list.component.html',
  styleUrl: './personas-list.component.css'
})
export class PersonasListComponent {
  readonly language = inject(LanguageService);
  private readonly service = inject(PersonasService);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;
  private detailRequest?: Subscription;
  private viewRequest?: Subscription;

  readonly nameInput = signal('');
  readonly appliedName = signal('');
  readonly estado = signal('');
  readonly tipo = signal('');
  readonly page = signal(0);
  readonly result = signal<PageResponse<PersonaListado> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly detailOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  readonly selectedDetail = signal<PersonaDetalle | null>(null);

  readonly formOpen = signal(false);
  readonly formLoading = signal(false);
  readonly saving = signal(false);
  readonly formError = signal('');
  readonly editingId = signal<number | null>(null);
  readonly form = signal<PersonaForm>(emptyForm());
  readonly photoFile = signal<File | null>(null);
  readonly confirmationOpen = signal(false);
  readonly confirmationBusy = signal(false);
  readonly confirmationError = signal('');
  readonly confirmationAction = signal<PendingAction | null>(null);
  readonly confirmationTarget = signal<PersonaListado | null>(null);
  readonly credentialOpen = signal(false);
  readonly credentialSaving = signal(false);
  readonly credentialError = signal('');
  readonly credentialPerson = signal<PersonaListado | null>(null);
  readonly credentialMode = signal<'create' | 'password'>('create');
  readonly credentialLogin = signal('');
  readonly credentialPassword = signal('');
  readonly credentialPasswordRepeat = signal('');

  constructor() {
    this.load(0);
  }

  submitSearch(event: Event): void {
    event.preventDefault();
    this.appliedName.set(this.nameInput().trim());
    this.load(0);
  }

  changeEstado(event: Event): void {
    this.estado.set((event.target as HTMLSelectElement).value);
    this.load(0);
  }

  changeTipo(event: Event): void {
    this.tipo.set((event.target as HTMLSelectElement).value);
    this.load(0);
  }

  previousPage(): void {
    if (this.page() > 0) this.load(this.page() - 1);
  }

  nextPage(): void {
    const result = this.result();
    if (result && !result.last) this.load(this.page() + 1);
  }

  openCreate(): void {
    this.detailRequest?.unsubscribe();
    this.editingId.set(null);
    this.form.set(emptyForm());
    this.photoFile.set(null);
    this.formError.set('');
    this.formLoading.set(false);
    this.formOpen.set(true);
  }

  openEdit(persona: PersonaListado): void {
    this.detailRequest?.unsubscribe();
    this.editingId.set(persona.codper);
    this.form.set(emptyForm());
    this.photoFile.set(null);
    this.formError.set('');
    this.formLoading.set(true);
    this.formOpen.set(true);
    this.detailRequest = this.service.detail(persona.codper)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.form.set(this.formFromDetail(detail));
          this.formLoading.set(false);
        },
        error: () => {
          this.formLoading.set(false);
          this.formError.set(this.language.text('peopleFormLoadError'));
        }
      });
  }

  openDetails(persona: PersonaListado): void {
    this.viewRequest?.unsubscribe();
    this.selectedDetail.set(null);
    this.detailError.set('');
    this.detailLoading.set(true);
    this.detailOpen.set(true);
    this.viewRequest = this.service.detail(persona.codper)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => {
          this.selectedDetail.set(detail);
          this.detailLoading.set(false);
        },
        error: () => {
          this.detailLoading.set(false);
          this.detailError.set(this.language.text('peopleDetailError'));
        }
      });
  }

  closeDetails(): void {
    this.viewRequest?.unsubscribe();
    this.detailOpen.set(false);
    this.selectedDetail.set(null);
    this.detailError.set('');
  }

  printDetails(): void {
    const detail = this.selectedDetail();
    if (!detail) return;
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (!popup) {
      this.detailError.set(this.language.text('peoplePrintBlocked'));
      return;
    }

    const printDocument = popup.document;
    printDocument.open();
    printDocument.write('<!doctype html><html><head><meta charset="utf-8"><title></title><style>body{font:15px Arial,sans-serif;color:#24303a;margin:36px}h1{font-size:24px;margin:0 0 6px}.date{color:#66717c;margin:0 0 24px}.person-photo,.person-photo-placeholder{width:110px;height:110px;object-fit:cover;border-radius:50%;margin-bottom:16px}.person-photo-placeholder{display:grid;place-items:center;background:#e7eef6;color:#4d7197;font-size:40px;font-weight:bold}.person-data{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;border-top:1px solid #ccd5da}.person-data div{padding:11px 0;border-bottom:1px solid #e2e7ea}.person-data dt{font-size:12px;font-weight:bold;color:#58656e;margin-bottom:5px}.person-data dd{margin:0;overflow-wrap:anywhere}@media print{body{margin:18mm}}</style></head><body></body></html>');
    printDocument.close();
    printDocument.title = this.fullName(detail);
    const heading = printDocument.createElement('h1');
    heading.textContent = this.fullName(detail);
    printDocument.body.appendChild(heading);
    const date = printDocument.createElement('p');
    date.className = 'date';
    date.textContent = this.language.text('peoplePrintDate') + ': ' + new Date().toLocaleString();
    printDocument.body.appendChild(date);

    if (detail.foto) {
      const photo = printDocument.createElement('img');
      photo.className = 'person-photo';
      photo.alt = this.language.text('peoplePhoto');
      photo.src = this.photoUrl(detail.foto);
      printDocument.body.appendChild(photo);
    } else {
      const placeholder = printDocument.createElement('div');
      placeholder.className = 'person-photo-placeholder';
      placeholder.textContent = this.fullName(detail).trim().charAt(0).toUpperCase() || '?';
      printDocument.body.appendChild(placeholder);
    }

    const fields: Array<[string, string]> = [
      [this.language.text('peopleCode'), String(detail.codper)],
      [this.language.text('peopleCi'), detail.ci === null ? this.language.text('peopleCiNotProvided') : String(detail.ci)],
      [this.language.text('peopleGender'), this.genderLabel(detail.genero)],
      [this.language.text('peopleType'), this.typeLabel(detail.tipoper)],
      [this.language.text('peopleStatus'), detail.estado === 1 ? this.language.text('peopleActive') : this.language.text('peopleInactive')],
      [this.language.text('peoplePhones'), detail.telefonos.length ? detail.telefonos.join(', ') : this.language.text('peopleNoPhone')],
      [this.language.text('peopleLogin'), detail.login ?? this.language.text('peopleNoAccount')],
      [this.language.text('peopleAccountStatus'), detail.login
        ? (detail.estadoCuenta === 1 ? this.language.text('peopleAccountActive') : this.language.text('peopleAccountInactive'))
        : this.language.text('peopleNoAccount')]
    ];
    const list = printDocument.createElement('dl');
    list.className = 'person-data';
    for (const [label, value] of fields) {
      const cell = printDocument.createElement('div');
      const term = printDocument.createElement('dt');
      term.textContent = label;
      const description = printDocument.createElement('dd');
      description.textContent = value;
      cell.append(term, description);
      list.appendChild(cell);
    }
    printDocument.body.appendChild(list);

    const pendingImages = Array.from(printDocument.images)
      .filter(image => !image.complete)
      .map(image => new Promise<void>(resolve => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      }));
    void Promise.all(pendingImages).then(() => {
      popup.focus();
      popup.onafterprint = () => popup.close();
      popup.print();
    });
  }

  closeForm(): void {
    if (this.saving()) return;
    this.detailRequest?.unsubscribe();
    this.formOpen.set(false);
    this.formError.set('');
  }

  openCredential(persona: PersonaListado): void {
    this.credentialPerson.set(persona);
    this.credentialMode.set(persona.login ? 'password' : 'create');
    this.credentialLogin.set(persona.login ?? '');
    this.credentialPassword.set('');
    this.credentialPasswordRepeat.set('');
    this.credentialError.set('');
    this.credentialOpen.set(true);
  }

  closeCredential(): void {
    if (this.credentialSaving() || this.confirmationBusy()) return;
    this.credentialOpen.set(false);
    this.credentialPerson.set(null);
    this.credentialLogin.set('');
    this.credentialPassword.set('');
    this.credentialPasswordRepeat.set('');
    this.credentialError.set('');
  }

  requestCredentialConfirmation(event: Event): void {
    event.preventDefault();
    const person = this.credentialPerson();
    if (!person || this.credentialSaving()) return;
    if (this.credentialPassword() !== this.credentialPasswordRepeat()) {
      this.credentialError.set(this.language.text('peoplePasswordsMismatch'));
      return;
    }
    this.credentialError.set('');
    this.confirmationError.set('');
    this.confirmationAction.set(this.credentialMode() === 'create' ? 'createAccount' : 'changePassword');
    this.confirmationTarget.set(person);
    this.confirmationOpen.set(true);
  }

  requestStatusChange(persona: PersonaListado): void {
    this.confirmationAction.set(persona.estado === 1 ? 'deactivate' : 'reactivate');
    this.confirmationTarget.set(persona);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  requestSaveConfirmation(event: Event): void {
    event.preventDefault();
    if (this.saving() || this.formLoading()) return;
    const ciText = this.form().ci.trim();
    const ci = ciText ? Number(ciText) : null;
    if (ciText && (!/^\d+$/.test(ciText) || !Number.isSafeInteger(ci) || Number(ci) <= 0 || Number(ci) > 2147483647)) {
      this.formError.set(this.language.text('peopleCiInvalid'));
      return;
    }
    this.formError.set('');
    this.confirmationAction.set('save');
    this.confirmationTarget.set(null);
    this.confirmationError.set('');
    this.confirmationOpen.set(true);
  }

  confirmationMessageKey(): string {
    switch (this.confirmationAction()) {
      case 'save':
        return this.editingId() === null ? 'peopleConfirmCreate' : 'peopleConfirmUpdate';
      case 'deactivate': return 'peopleConfirmDeactivate';
      case 'reactivate': return 'peopleConfirmReactivate';
      case 'createAccount': return 'peopleConfirmCreateAccount';
      case 'changePassword': return 'peopleConfirmChangePassword';
      default: return '';
    }
  }

  confirmationAcceptKey(): string {
    switch (this.confirmationAction()) {
      case 'save': return 'peopleConfirmAccept';
      case 'deactivate': return 'peopleDeactivate';
      case 'reactivate': return 'peopleReactivate';
      case 'createAccount': return 'peopleConfirmAccountSave';
      case 'changePassword': return 'peopleConfirmAccountSave';
      default: return 'peopleConfirmAccept';
    }
  }

  cancelConfirmation(): void {
    if (this.confirmationBusy()) return;
    this.resetConfirmation();
  }

  async confirmPendingAction(): Promise<void> {
    const action = this.confirmationAction();
    if (!action || this.confirmationBusy()) return;
    this.confirmationError.set('');

    if (action === 'save') {
      await this.executeSave();
      return;
    }

    const target = this.confirmationTarget();
    if (!target) return;
    this.confirmationBusy.set(true);
    if (action === 'createAccount' || action === 'changePassword') this.credentialSaving.set(true);
    try {
      if (action === 'deactivate' || action === 'reactivate') {
        await firstValueFrom(this.service.changeStatus(target.codper, action === 'deactivate' ? 0 : 1));
      } else if (action === 'createAccount') {
        await firstValueFrom(this.service.createAccount(target.codper, {
          login: this.credentialLogin().trim(),
          passwd: this.credentialPassword(),
          repetirPasswd: this.credentialPasswordRepeat()
        }));
      } else {
        await firstValueFrom(this.service.changePassword(target.codper, {
          passwd: this.credentialPassword(),
          repetirPasswd: this.credentialPasswordRepeat()
        }));
      }
      this.resetConfirmation();
      if (action === 'createAccount' || action === 'changePassword') this.closeCredentialAfterSave();
      this.load(0);
    } catch (error) {
      if (action === 'createAccount' || action === 'changePassword') {
        this.resetConfirmation();
        this.credentialError.set(error instanceof HttpErrorResponse && error.status === 409
          ? this.language.text('peopleAccountConflict')
          : this.language.text('peopleAccountSaveError'));
      } else {
        this.confirmationError.set(this.language.text('peopleStatusChangeError'));
      }
    } finally {
      this.credentialSaving.set(false);
      this.confirmationBusy.set(false);
    }
  }

  private closeCredentialAfterSave(): void {
    this.credentialOpen.set(false);
    this.credentialPerson.set(null);
    this.credentialLogin.set('');
    this.credentialPassword.set('');
    this.credentialPasswordRepeat.set('');
    this.credentialError.set('');
  }

  private resetConfirmation(): void {
    this.confirmationOpen.set(false);
    this.confirmationAction.set(null);
    this.confirmationTarget.set(null);
    this.confirmationError.set('');
  }

  updateField(field: 'ci' | 'nombre' | 'ap' | 'am' | 'genero' | 'tipoper', value: string): void {
    this.form.update(current => ({ ...current, [field]: value }));
  }

  updatePhone(index: number, value: string): void {
    this.form.update(current => ({
      ...current,
      telefonos: current.telefonos.map((phone, phoneIndex) => phoneIndex === index ? value : phone)
    }));
  }

  addPhone(): void {
    if (this.form().telefonos.length < 20) {
      this.form.update(current => ({ ...current, telefonos: [...current.telefonos, ''] }));
    }
  }

  removePhone(index: number): void {
    this.form.update(current => {
      const telefonos = current.telefonos.filter((_, phoneIndex) => phoneIndex !== index);
      return { ...current, telefonos: telefonos.length ? telefonos : [''] };
    });
  }

  selectPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      this.photoFile.set(null);
      this.formError.set(this.language.text('peoplePhotoTypeError'));
      input.value = '';
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.photoFile.set(null);
      this.formError.set(this.language.text('peoplePhotoTooLarge'));
      input.value = '';
      return;
    }
    this.formError.set('');
    this.photoFile.set(file);
  }

  private async executeSave(): Promise<void> {
    if (this.saving() || this.formLoading()) return;
    const values = this.form();
    const ciText = values.ci.trim();
    const ci = ciText ? Number(ciText) : null;
    const payload: PersonaPayload = {
      ci,
      nombre: values.nombre.trim(),
      ap: values.ap.trim() || null,
      am: values.am.trim() || null,
      genero: values.genero,
      tipoper: values.tipoper,
      foto: values.foto,
      telefonos: values.telefonos.map(phone => phone.trim()).filter(Boolean)
    };

    this.saving.set(true);
    this.confirmationBusy.set(true);
    this.confirmationError.set('');
    try {
      const photo = this.photoFile();
      if (photo) {
        const uploaded: FotoResponse = await firstValueFrom(this.service.uploadPhoto(photo));
        payload.foto = uploaded.foto;
      }
      const currentId = this.editingId();
      if (currentId === null) await firstValueFrom(this.service.create(payload));
      else await firstValueFrom(this.service.update(currentId, payload));
      this.resetConfirmation();
      this.formOpen.set(false);
      this.load(0);
    } catch (error) {
      this.confirmationError.set(error instanceof HttpErrorResponse && error.status === 409
        ? this.language.text('peopleCiConflict')
        : this.language.text('peopleSaveError'));
    } finally {
      this.saving.set(false);
      this.confirmationBusy.set(false);
    }
  }

  fullName(persona: PersonaListado): string {
    return [persona.nombre, persona.ap, persona.am].filter(value => !!value?.trim()).join(' ');
  }

  genderLabel(genero: string): string {
    if (genero.toUpperCase() === 'M') return this.language.text('genderMale');
    if (genero.toUpperCase() === 'F') return this.language.text('genderFemale');
    return genero;
  }

  typeLabel(tipo: string): string {
    if (tipo.toUpperCase() === 'A') return this.language.text('peopleAdministrative');
    if (tipo.toUpperCase() === 'P') return this.language.text('peoplePublic');
    return tipo;
  }

  photoUrl(foto: string): string {
    if (/^https?:\/\//i.test(foto)) return foto;
    if (foto.startsWith('/')) return `http://localhost:8080${foto}`;
    return `http://localhost:8080/mobile/files/${encodeURIComponent(foto)}`;
  }

  hideBrokenPhoto(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  load(page: number): void {
    this.listRequest?.unsubscribe();
    this.page.set(page);
    this.loading.set(true);
    this.error.set('');
    this.listRequest = this.service.list({
      nombre: this.appliedName(), estado: this.estado(), tipo: this.tipo()
    }, page).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: response => {
        this.result.set(response);
        this.loading.set(false);
      },
      error: () => {
        this.result.set(null);
        this.loading.set(false);
        this.error.set(this.language.text('peopleLoadError'));
      }
    });
  }

  private formFromDetail(detail: PersonaDetalle): PersonaForm {
    return {
      ci: detail.ci?.toString() ?? '',
      nombre: detail.nombre ?? '',
      ap: detail.ap ?? '',
      am: detail.am ?? '',
      genero: detail.genero ?? '',
      tipoper: detail.tipoper ?? '',
      foto: detail.foto ?? null,
      telefonos: detail.telefonos?.length ? [...detail.telefonos] : ['']
    };
  }
}