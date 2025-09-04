import { Component, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, Observable } from 'rxjs';
import { WebcamImage } from 'ngx-webcam';
import { Router } from '@angular/router';


interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  idNumber: string;
  docExpiry: Date | null;
  password: string;
  confirmPassword: string;
  selfie?: string; // On ajoute le selfie
}

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent implements OnDestroy {

// Modèle des données du formulaire
  registerData: RegisterData = {
    firstName: '',
    lastName: '',
    email: '',
    idNumber: '',
    docExpiry: null,
    password: '',
    confirmPassword: ''
  };


  // Date minimale pour l'expiration (aujourd'hui)
  minDate = new Date();

  // Fichier du document téléchargé
  docFile: File | null = null;
  selectedFileName = '';
  fileError = false;
  docPreviewUrl: string | null = null;

  // Erreur si la date d'expiration est passée (pour <mat-error>)
  datePastError = false;

  // Afficher / masquer les mots de passe
  hidePassword = true;
  hideConfirm = true;

  // Webcam
  @ViewChild('video', { static: true }) videoElement!: ElementRef<HTMLVideoElement>;
  webcamActive = false;     // True si la caméra est allumée
  selfieCaptured = false;   // True si une photo a été prise
  selfieImage: string | null = null; // Base64 pour l'aperçu
  stream: MediaStream | null = null; // Référence au flux pour arrêter les pistes

  constructor(private snackBar: MatSnackBar, private router: Router) {}

  // =========================
  // Webcam: démarrer / capturer / arrêter
  // =========================

  /**
   * Démarre la webcam et affiche le flux dans la balise <video>.
   */
  startWebcam() {
    // Active la zone vidéo (la balise <video> est toujours dans le template)
    this.webcamActive = true;

    // Demande l'accès à la caméra
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        this.stream = stream;
        // Affecte le flux au srcObject de la vidéo
        this.videoElement.nativeElement.srcObject = stream;
        // Autoplay est déjà activé dans le template
      })
      .catch(err => {
        console.error('Erreur accès webcam:', err);
        this.webcamActive = false;
        this.snackBar.open('Impossible d’accéder à la webcam', 'Fermer', {
          duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
        });
      });
  }

  /**
   * Capture une image depuis la vidéo dans un canvas temporaire,
   * convertit en Base64 (PNG) et stocke dans registerData.selfie.
   */
  captureSelfie() {
    if (!this.videoElement || !this.webcamActive) return;

    const video = this.videoElement.nativeElement;

    // Crée un canvas aux dimensions du flux vidéo
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;  // fallback si les métadonnées ne sont pas prêtes
    canvas.height = video.videoHeight || 480;

    // Dessine la frame actuelle
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.snackBar.open('Capture impossible (contexte canvas)', 'Fermer', { duration: 3000 });
      return;
    }
    ctx.drawImage(video, 0, 0);

    // Convertit en Base64 (PNG)
    this.selfieImage = canvas.toDataURL('image/png');
    this.registerData.selfie = this.selfieImage;

    // Marque comme capturé et coupe la caméra pour libérer le périphérique
    this.selfieCaptured = true;
    this.stopWebcam();
  }

  /**
   * Permet à l’utilisateur de refaire la photo:
   * réinitialise l’aperçu et relance la webcam.
   */
  retakeSelfie() {
    this.selfieCaptured = false;
    this.selfieImage = null;
    this.registerData.selfie = undefined;
    this.startWebcam();
  }

  /**
   * Arrête proprement toutes les pistes vidéo pour libérer la caméra.
   */
  stopWebcam() {
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    this.webcamActive = false;
  }

  /**
   * Par sécurité, on arrête la webcam si le composant est détruit.
   */
  ngOnDestroy(): void {
    this.stopWebcam();
  }

  // =========================
  // Upload du document d'identité
  // =========================

  /**
   * Gère le fichier sélectionné : vérifie le type, garde le nom,
   * et affiche un aperçu si c'est une image.
   */
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;

    this.docPreviewUrl = null;

    if (!file) {
      this.docFile = null;
      this.selectedFileName = '';
      this.fileError = true;
      return;
    }

    // Types acceptés (PDF + images courantes)
    const validTypes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/heic',
      'image/heif'
    ];

    if (!validTypes.includes(file.type)) {
      this.snackBar.open('Type de fichier non supporté (image ou PDF uniquement)', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      this.docFile = null;
      this.selectedFileName = '';
      this.fileError = true;
      return;
    }

    this.docFile = file;
    this.selectedFileName = file.name;
    this.fileError = false;

    // Aperçu si c'est une image
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        this.docPreviewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  // =========================
  // Validations simples côté front
  // =========================

  /** Regex simple pour l'e-mail */
  validateEmail(email: string): boolean {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test((email || '').toLowerCase());
  }

  /** ID alphanumérique + '-' + '_' de 4 à 30 caractères */
  validateIdNumber(id: string): boolean {
    return /^[A-Z0-9\-_]{4,30}$/i.test(id || '');
  }

  // Afficher/masquer les champs mot de passe
  togglePassword() { this.hidePassword = !this.hidePassword; }
  toggleConfirm() { this.hideConfirm = !this.hideConfirm; }

  // =========================
  // Soumission du formulaire (mock, sans backend)
  // =========================

  onRegister() {
    // Champs obligatoires
    if (
      !this.registerData.firstName ||
      !this.registerData.lastName ||
      !this.registerData.email ||
      !this.registerData.idNumber ||
      !this.registerData.docExpiry ||
      !this.registerData.password ||
      !this.registerData.confirmPassword
    ) {
      this.snackBar.open('Veuillez remplir tous les champs obligatoires', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Email: format
    if (!this.validateEmail(this.registerData.email)) {
      this.snackBar.open('Format email incorrect', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Numéro de document
    if (!this.validateIdNumber(this.registerData.idNumber)) {
      this.snackBar.open('Numéro de document invalide (4–30 caractères, alphanumériques, - et _)', 'Fermer', {
        duration: 3500, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Date future (on normalise à minuit pour la comparaison)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(this.registerData.docExpiry as Date);
    exp.setHours(0, 0, 0, 0);
    this.datePastError = exp <= today;
    if (this.datePastError) {
      this.snackBar.open('La date d’expiration doit être dans le futur', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Mot de passe: longueur minimale
    if ((this.registerData.password || '').length < 8) {
      this.snackBar.open('Mot de passe trop court (min. 8 caractères)', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Mot de passe = confirmation (bloque si différent)
    if (this.registerData.password !== this.registerData.confirmPassword) {
      this.snackBar.open('Les mots de passe ne correspondent pas', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Document d’identité obligatoire
    if (!this.docFile) {
      this.fileError = true;
      this.snackBar.open('Veuillez joindre une copie du document (image ou PDF)', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Selfie obligatoire
    if (!this.registerData.selfie) {
      this.snackBar.open('Veuillez prendre un selfie via la webcam', 'Fermer', {
        duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
      });
      return;
    }

    // Si toutes les validations passent → simulation de succès
    this.snackBar.open('Compte créé (simulation)', 'Fermer', {
      duration: 3000, horizontalPosition: 'center', verticalPosition: 'top',
    });

    // On log seulement des infos non sensibles (ex: nom du fichier)
    console.log('Register data:', {
      ...this.registerData,
      docFileName: this.docFile?.name
    });

    // Redirection vers la page de login après un petit délai
setTimeout(() => {
  this.router.navigate(['/login']);
}, 1000); // 1 seconde pour laisser le temps de voir le snackbar
    
  }



}
