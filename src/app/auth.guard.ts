import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(public router: Router, private authService: AuthService) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['login']);
      return false;
    }

    // Check for Group Permission
    const requiredGroup = route.data['group'];
    // if (requiredGroup) {
    //   if (!this.authService.hasPermission(requiredGroup)) {
    //     alert('Access Denied: You do not have permission to view this page.');
    //     return false;
    //   }
    // }
    return true;
  }
}