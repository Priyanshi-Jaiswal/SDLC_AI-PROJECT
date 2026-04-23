import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AppService } from '../../app.service';
import { AuthService } from '../../auth.service'; 
import { PERMISSIONS } from '../../menu.groups';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  isShowSideNav = true;
  loginDateTime: string = ''; 
  imagePath = 'assets/img/genisis.png';
  user: any;
  selectedMenu: string = '';
  isShowSettingSubMenu: boolean = false;

  groups = PERMISSIONS;

  // 2. Inject AuthService in the constructor
  constructor(
    private appService: AppService, 
    private router: Router,
    public authService: AuthService 
  ) { 
    this.updateLoginDateTime();
  }

  ngOnInit() {
    this.getUser();
  }

  updateLoginDateTime() {
    const now = new Date();
    this.loginDateTime = now.toLocaleString();
  }

  getUser() {
    this.user = sessionStorage.getItem('user')?.toUpperCase();
    return this.user;
  }

  toggle(){
    this.isShowSideNav = !this.isShowSideNav;
    this.appService.sideNavShowEvent(this.isShowSideNav);
  }

  toggleSettingsSubMenu() {
    this.isShowSettingSubMenu = !this.isShowSettingSubMenu;
  }

  // 3. Update the logout method
  logout() {
    // This calls the service which clears localStorage (tokens) AND sessionStorage
    this.authService.logout(); 
  }

  goToSettingsPage() {
    this.router.navigate(['/settings']); 
  }
}