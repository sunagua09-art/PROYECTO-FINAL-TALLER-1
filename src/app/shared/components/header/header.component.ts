import { afterNextRender, Component, computed, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import type { NavigationRole } from '../../../core/models/library.models';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { PersonasService } from '../../../core/services/personas.service';
import { roleLabelKey } from '../../data/menu.data';

@Component({
  selector: 'app-header',
  imports: [FormsModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly language = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly personasService = inject(PersonasService);
  private readonly dateNow = signal(new Date());
  readonly currentDate = computed(() => new Intl.DateTimeFormat(this.language.locale(), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(this.dateNow()));
  readonly roles = input<NavigationRole[]>([]);
  readonly selectedRoleId = input<number | null>(null);
  readonly rolesLoading = input(false);
  readonly roleChange = output<number | null>();
  readonly menuClick = output<void>();
  readonly loginClick = output<void>();
  readonly profileOpen = signal(false);
  readonly photoDialogOpen = signal(false);
  readonly selectedPhoto = signal<File | null>(null);
  readonly photoSaving = signal(false);
  readonly photoError = signal('');

  constructor() {
    effect(() => {
      const date = this.currentDate();
      console.info(this.language.text('dateLabel') + ': ' + date.toLocaleUpperCase(this.language.locale()));
    });

    afterNextRender(() => {
      let timer: ReturnType<typeof setTimeout>;
      const updateDate = () => {
        clearTimeout(timer);
        const now = new Date();
        if (this.dateNow().toDateString() !== now.toDateString()) this.dateNow.set(now);
        const midnight = new Date(now);
        midnight.setHours(24, 0, 0, 0);
        timer = setTimeout(updateDate, midnight.getTime() - now.getTime());
      };
      updateDate();
      window.addEventListener('focus', updateDate);
      document.addEventListener('visibilitychange', updateDate);
      this.destroyRef.onDestroy(() => {
        clearTimeout(timer);
        window.removeEventListener('focus', updateDate);
        document.removeEventListener('visibilitychange', updateDate);
      });
    });
  }

  openPhotoDialog(): void {
    if (!this.auth.isAuthenticated()) return;
    this.profileOpen.set(false);
    this.selectedPhoto.set(null);
    this.photoError.set('');
    this.photoDialogOpen.set(true);
  }

  closePhotoDialog(): void {
    if (this.photoSaving()) return;
    this.photoDialogOpen.set(false);
    this.selectedPhoto.set(null);
    this.photoError.set('');
  }

  selectProfilePhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.selectedPhoto.set(null);
      this.photoError.set(this.language.text('profilePhotoTypeError'));
      input.value = '';
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.selectedPhoto.set(null);
      this.photoError.set(this.language.text('profilePhotoSizeError'));
      input.value = '';
      return;
    }
    this.photoError.set('');
    this.selectedPhoto.set(file);
  }

  async saveProfilePhoto(event: Event): Promise<void> {
    event.preventDefault();
    const photo = this.selectedPhoto();
    if (!photo || this.photoSaving()) return;

    this.photoSaving.set(true);
    this.photoError.set('');
    try {
      const response = await firstValueFrom(this.personasService.uploadProfilePhoto(photo));
      this.auth.updatePhoto(response.foto);
      this.photoDialogOpen.set(false);
      this.selectedPhoto.set(null);
    } catch {
      this.photoError.set(this.language.text('profilePhotoSaveError'));
    } finally {
      this.photoSaving.set(false);
    }
  }

  photoUrl(foto: string): string {
    if (/^https?:\/\//i.test(foto)) return foto;
    if (foto.startsWith('/')) return "http://localhost:8080" + foto;
    return "http://localhost:8080/mobile/files/" + encodeURIComponent(foto);
  }

  hideBrokenProfilePhoto(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  rolePlaceholder(): string {
    if (!this.auth.isAuthenticated()) return this.language.text('connect');
    if (this.rolesLoading()) return this.language.text('loadingRoles');
    return this.roles().length ? this.language.text('selectRole') : this.language.text('noRolesAvailable');
  }

  roleLabel(role: NavigationRole): string {
    const key = roleLabelKey(role);
    return key ? this.language.text(key) : role.nombre;
  }

  logout(): void {
    this.auth.logout();
    this.profileOpen.set(false);
  }
}
