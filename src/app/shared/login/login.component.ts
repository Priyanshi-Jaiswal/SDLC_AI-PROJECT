// import { Component, OnInit } from '@angular/core';
// import { FormBuilder, Validators } from '@angular/forms';
// import { Router } from '@angular/router';

// @Component({
//   selector: 'app-login',
//   templateUrl: './login.component.html',
//   styleUrls: ['./login.component.scss']
// })
// export class LoginComponent implements OnInit {
//   loginForm: any;
//   user: string = '';

//   constructor(private router: Router, private formBuilder: FormBuilder) { }

//   ngOnInit(): void {
//     this.loginForm = this.formBuilder.group({
//       "username": ['', [Validators.required]],
//       "password": ['', [Validators.required]],
//     })
//   }

//   onLogin() {
//     sessionStorage.setItem('isFirstTimeLoad', 'true');
//     if (this.loginForm.valid) {
//       const { username, password } = this.loginForm.value;
//       sessionStorage.setItem('userName', username);

//       if (username === 'admin' && password === 'admin') {
//         this.router.navigate(['/askMe'])
//       } else {
//         alert('Incorrect Username or Password');
//         this.loginForm.reset();
//       }
//     }
//   }
// }







// import { Component, OnInit } from '@angular/core';
// import { FormBuilder, Validators } from '@angular/forms';
// import { Router } from '@angular/router';
// import { AuthService } from '../../auth.service'; // Import AuthService

// @Component({
//   selector: 'app-login',
//   templateUrl: './login.component.html',
//   styleUrls: ['./login.component.scss']
// })
// export class LoginComponent implements OnInit {
//   loginForm: any;
//   isLoading = false; // Add a loading state if you want to disable the button

//   constructor(
//     private router: Router, 
//     private formBuilder: FormBuilder,
//     private authService: AuthService // Inject AuthService
//   ) { }

//   ngOnInit(): void {
//     // If already logged in, redirect
//     if (this.authService.isLoggedIn()) {
//       // this.router.navigate(['/askMe']);
//       localStorage.clear();
//     sessionStorage.clear();
//     }

//     this.loginForm = this.formBuilder.group({
//       "username": ['', [Validators.required]],
//       "password": ['', [Validators.required]],
//     });
//   }

//   onLogin() {
//     sessionStorage.setItem('isFirstTimeLoad', 'true');
    
//     if (this.loginForm.valid) {
//       const { username, password } = this.loginForm.value;
//       this.isLoading = true;

//       // Call Keycloak
//       this.authService.login(username, password).subscribe({
//         next: () => {
//           this.isLoading = false;
//           // Navigation handled in component for flexibility
//           this.router.navigate(['/askMe']);
//         },
//         error: (err) => {
//           this.isLoading = false;
//           console.error('Login Failed', err);
//           alert('Invalid Username or Password'); // Keep your alert style
//           this.loginForm.reset();
//         }
//       });
//     }
//   }
// }








import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  loginForm: any;
  isLoading = false;

  // Domain Mapping
  domainMap: { [key: string]: string } = {
    'cognizant.com': 'Cognizant',
    'charter.com': 'Charter',
    'telefonica.com': 'Telefonica'
  };

  constructor(
    private router: Router, 
    private formBuilder: FormBuilder,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      localStorage.clear();
      sessionStorage.clear();
    }

    this.loginForm = this.formBuilder.group({
      "username": ['', [Validators.required]], 
      "password": ['', [Validators.required]],
    });
  }

  onLogin() {
    sessionStorage.setItem('isFirstTimeLoad', 'true');
    
    if (this.loginForm.valid) {
      const { username, password } = this.loginForm.value;
      this.isLoading = true;

      // 1. Check Email format
      if (!username.includes('@')) {
        alert('Please use your full email address (e.g., user@cognizant.com)');
        this.isLoading = false;
        return;
      }

      // 2. Detect Realm
      const domain = username.split('@')[1].toLowerCase();
      const targetRealm = this.domainMap[domain];

      if (!targetRealm) {
        alert('Access Denied: Organization not recognized.');
        this.isLoading = false;
        return;
      }

      // 3. Login to that Realm
      this.authService.login(username, password, targetRealm).subscribe({
        next: () => {
          this.isLoading = false;
          this.router.navigate(['/askMe']);
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Login Failed', err);
          alert('Login Failed: Invalid credentials or account not set up.');
          this.loginForm.reset();
        }
      });
    }
  }
}