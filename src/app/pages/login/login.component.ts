import { Component } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  loginData = { email: '', password: '' };
  hidePassword = true; // par défaut le mot de passe est masqué

  constructor(private snackBar: MatSnackBar) {}

  // Afficher / masquer mot de passe
  togglePassword() {
    this.hidePassword = !this.hidePassword;
  }

  // Validation email
  validateEmail(email: string): boolean {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test((email || '').toLowerCase());
  }

  // Soumission login
  onLogin() {
    // Vérifie si tous les champs sont remplis
    if (!this.loginData.email || !this.loginData.password) {
      this.snackBar.open('Veuillez remplir tous les champs', 'Fermer', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
      return;
    }

    // Vérifie le format email
    if (!this.validateEmail(this.loginData.email)) {
      this.snackBar.open('Format email incorrect', 'Fermer', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
      return;
    }

    // Vérifie la longueur du mot de passe
    if ((this.loginData.password || '').length < 8) {
      this.snackBar.open('Mot de passe trop court (min. 8 caractères)', 'Fermer', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
      return;
    }

    // Si tout est bon → simulation de succès
    this.snackBar.open('Connexion réussie ', 'Fermer', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });

    console.log('Login data:', this.loginData);
  }
}
