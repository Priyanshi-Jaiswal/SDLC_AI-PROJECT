import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { FileUploadComponent } from './main/file-upload/file-upload.component';
import { PromptsComponent } from './main/prompts/prompts.component';
import { TestCaseManagementComponent } from '././main/test-case-management/test-case-management.component';
import { LoginComponent } from '././shared/login/login.component';
import { JiraComponent } from './main/jira/jira.component';
import { UserStoryComponent } from './main/user-story/user-story.component';
import { ProjectsComponent } from './main/projects/projects.component';
import { MyWorkspaceComponent } from './main/my-workspace/my-workspace.component';
import { AuthGuard } from './auth.guard';
import { ReportComponent } from './main/report/report.component';
import { TestbedComponent } from './main/testbed/testbed.component';
import { SettingsComponent } from './main/settings/settings.component';
import { InsightsComponent } from './main/insights/insights.component';
import { EpicComponent } from './main/epic/epic.component';
import { BusinessReqComponent } from './main/business-req/business-req.component';
import { FunctionalReqComponent } from './main/functional-req/functional-req.component';
import { DashboardComponent } from './main/dashboard/dashboard.component';
import { TestcaseComponent } from './main/testcase/testcase.component';
import { DesignDocumentComponent } from './main/design-document/design-document.component';
import { PenetrationTestingComponent } from './main/penetration-testing/penetration-testing.component';
import { PERMISSIONS } from './menu.groups';
import { AdminGuard } from './admin.guard';
import { group } from '@angular/animations';

export const routes: Routes = [
  // PUBLIC
  { path: 'login', component: LoginComponent },  

  // SECURED ROUTES (Mapped to Permission Groups)
  { 
    path: 'askMe', 
    component: PromptsComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.ASK_ME } 
  },
  { 
    path: 'fileUpload', 
    component: FileUploadComponent, 
    canActivate: [AuthGuard] 
    // No specific group mapping available for File Upload, kept as general Auth
  },  
  { 
    path: 'testCaseManagement', 
    component: TestCaseManagementComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.TEST_EXECUTION } 
  },
  { 
    path: 'userStory', 
    component: UserStoryComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.USER_STORY } 
  },  
  { 
    path: 'projects', 
    component: ProjectsComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.PROJECTS }
  }, 
  { 
    path: 'workSpace', 
    component: MyWorkspaceComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.MY_WORKSPACE } 
  },  
  { 
    path: 'jira', 
    component: JiraComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'report', 
    component: ReportComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'testbed', 
    component: TestbedComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'settings', 
    component: SettingsComponent, 
    // Protected by AuthGuard (checking group) AND AdminGuard (checking role)
    canActivate: [AuthGuard, AdminGuard],
    data: { group: PERMISSIONS.SETTINGS } 
  },
  { 
    path: 'insights', 
    component: InsightsComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'epic', 
    component: EpicComponent, 
    canActivate: [AuthGuard] 
  },
  { 
    path: 'businessReq', 
    component: BusinessReqComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.BUSINESS_REQ } 
  },
  { 
    path: 'functionalReq', 
    component: FunctionalReqComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.FUNCTIONAL_REQ } 
  },
  { 
    path: 'functionalReq/:brId', 
    component: FunctionalReqComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.FUNCTIONAL_REQ }
  },
  { 
    path: 'userStory/:id', 
    component: UserStoryComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.USER_STORY }
  },
  { 
    path: 'dashboard', 
    component: DashboardComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.REPO } // Mapped based on comment in menu.groups.ts
  },
  { 
    path: 'testcase', 
    component: TestcaseComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.TEST_CASES }
  },
  { 
    path: 'designDocument', 
    component: DesignDocumentComponent, 
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.DESIGN_DOCUMENT }
  },

  {
    path: 'penetrationTesting',
    component: PenetrationTestingComponent,
    canActivate: [AuthGuard],
    data: { group: PERMISSIONS.PENETRATION_TESTING }
  },
  
  // DEFAULT
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {

}