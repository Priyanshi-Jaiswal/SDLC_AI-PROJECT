import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AppService } from '../../app.service';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../auth.service';
// import { GROUPS } from '../../menu.groups';
import { PERMISSIONS } from '../../menu.groups';

@Component({
  selector: 'app-nav-menu',
  templateUrl: './nav-menu.component.html',
  styleUrls: ['./nav-menu.component.scss']
})
export class NavMenuComponent implements OnInit {
  isShowPromptHistorySubMenu = true;
  isShowSettingSubMenu = true;
  isShowWorkSpaceSubMenu = true;
  isShowSideNav = true;
  selectedMenu: string = '';
  
  isShowReqSubMenu = true;
  isShowDevSubMenu = true;
  isShowTestSubMenu = true;
  isShowDesignSubMenu = true;

  // groups = GROUPS;
  perms = PERMISSIONS;

  constructor(private router: Router, private appService: AppService, public authService: AuthService) { }

  ngOnInit() {
    this.appService.sideNavData.subscribe((res: any) => {
      if (res === "") {
        this.isShowSideNav = true;
      }
      if (res === true) {
        this.isShowSideNav = true;
      } else if (res === false) {
        this.isShowSideNav = false;
      }
    });
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.selectedMenu = event.url;
        if (event.urlAfterRedirects.includes('?')) {
          this.selectedMenu = this.selectedMenu.split('?')[0]          
        }
      }
    });    
  }

  askMe() {
    this.router.navigate(['/askMe'])
  }

  report() {
    this.router.navigate(['/report'])
  }

  insights() {
    this.router.navigate(['/insights'])
  }

  testbed() {
    this.router.navigate(['/testbed'])
  }

  myWorkSpace() {
    this.router.navigate(['/workSpace'])
  }

  projects() {
    this.router.navigate(['/projects'])
  }

  epic() {
    this.router.navigate(['/epic'])
  }

  userStory() {
    this.router.navigate(['/userStory'])
  }

  testCaseManagement() {
    this.router.navigate(['/testCaseManagement']);
  }

  settings() {

  }

  document() {
    this.router.navigate(['/fileUpload']);
  }

  jira() {
    this.router.navigate(['/jira'])
  }

  businessReq(){
    this.router.navigate(['/businessReq'])
  }

  functionalReq(){
    this.router.navigate(['/functionalReq'])
  }

  designDocument(){
    this.router.navigate(['/designDocument'])
  }

  dashboard(){
    this.router.navigate(['/dashboard'])
  }

  testcase(){
    this.router.navigate(['/testcase'])
  }

  penetrationTesting(){
    this.router.navigate(['/penetrationTesting'])
  }
}
