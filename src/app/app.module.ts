import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { TokenInterceptor } from './token.interceptor';
import { AuthImagePipe } from './auth-image.pipe';
import { AppComponent } from './app.component';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { LoginComponent } from './shared/login/login.component';
import { NavMenuComponent } from './shared/nav-menu/nav-menu.component';
import { HeaderComponent } from './shared/header/header.component';
import { FooterComponent } from './shared/footer/footer.component';
import { AuthGuard } from './auth.guard';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSortModule } from '@angular/material/sort';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { FileUploadComponent } from './main/file-upload/file-upload.component';
import { JiraComponent } from './main/jira/jira.component';
import { MyWorkspaceComponent } from './main/my-workspace/my-workspace.component';
import { ProjectsComponent } from './main/projects/projects.component';
import { PromptsComponent } from './main/prompts/prompts.component';
import { TestCaseManagementComponent } from './main/test-case-management/test-case-management.component';
import { UserStoryComponent } from './main/user-story/user-story.component';
import { LoaderComponent } from './shared/loader/loader.component';
import { AddRowComponent } from './main/jira/add-row/add-row.component';
import { AddOrEditProjectComponent } from './main/projects/add-or-edit-project/add-or-edit-project.component';
import { AddUserstoryComponent } from './main/user-story/add-userstory/add-userstory.component';
import { AgGridModule } from 'ag-grid-angular';
import { AngularSplitModule } from 'angular-split';
import { ReportComponent } from './main/report/report.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideNativeDateAdapter } from '@angular/material/core';
import { DateTimePickerModule } from '@syncfusion/ej2-angular-calendars';
import { TestbedComponent } from './main/testbed/testbed.component';
import { AddTestbedComponent } from './main/testbed/add-testbed/add-testbed.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import { CanvasJSAngularChartsModule } from '@canvasjs/angular-charts';
import { SettingsComponent } from './main/settings/settings.component';
import { InsightsComponent } from './main/insights/insights.component';
import { CodeEditorModule } from '@ngstack/code-editor';
import { EpicComponent } from './main/epic/epic.component';
import { AddEpicComponent } from './main/epic/add-epic/add-epic.component';
import { BusinessReqComponent } from './main/business-req/business-req.component';
import { FunctionalReqComponent } from './main/functional-req/functional-req.component';
import { AddBusinessReqComponent } from './main/business-req/add-business-req/add-business-req.component';
import { AddFunctionalReqComponent } from './main/functional-req/add-functional-req/add-functional-req.component';
import { ReqDetailRendererComponent } from './main/functional-req/req-detail-renderer/req-detail-renderer.component';
import { ContentEditorComponent } from './main/content-editor/content-editor.component';
import { ChatInterfaceComponent } from './main/chat-interface/chat-interface.component';
import { DashboardComponent } from './main/dashboard/dashboard.component';
import { DocumentsComponent } from './main/documents/documents.component';
import { AddProjectComponent } from './main/documents/add-project/add-project.component';
// import { AddFileOrFolderComponent } from './main/documents/add-file-or-folder/add-file-or-folder.component';
import { AddChildItemDialogComponent } from './main/documents/add-child-item-dialog/add-child-item-dialog.component';
import { SaveAsDialogComponent } from './main/content-editor/save-as-dialog/save-as-dialog.component';
import { MatTree, MatTreeModule, MatTreeNode } from "@angular/material/tree";
import { TestcaseComponent } from './main/testcase/testcase.component';
import { DesignDocumentComponent } from './main/design-document/design-document.component';
import { DocumentEditorComponent } from './main/document-editor/document-editor.component';
import { SafeHtmlPipe } from './safe-html.pipe';
import { PenetrationTestingComponent } from './main/penetration-testing/penetration-testing.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    NavMenuComponent,
    HeaderComponent,
    FooterComponent,
    FileUploadComponent,
    JiraComponent,
    MyWorkspaceComponent,
    ProjectsComponent,
    PromptsComponent,
    TestCaseManagementComponent,
    UserStoryComponent,
    LoaderComponent,
    AddRowComponent,
    AddOrEditProjectComponent,
    AddUserstoryComponent,
    ReportComponent,
    TestbedComponent,
    AddTestbedComponent,
    SettingsComponent,
    InsightsComponent,
    EpicComponent,
    AddEpicComponent,
    BusinessReqComponent,
    // FunctionalReqComponent,
    AddBusinessReqComponent,
    AddFunctionalReqComponent,
    // ReqDetailRendererComponent,
    DocumentsComponent,
    ContentEditorComponent,
    ChatInterfaceComponent,
    DashboardComponent,
    AddProjectComponent,
    // AddFileOrFolderComponent,
    AddChildItemDialogComponent,
    SaveAsDialogComponent,
    TestcaseComponent,
    DesignDocumentComponent,
    DocumentEditorComponent,
    AuthImagePipe,
    SafeHtmlPipe,
    PenetrationTestingComponent
  ],
  imports: [
    CommonModule,
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    BrowserAnimationsModule,
    MatInputModule,
    DateTimePickerModule,
    MatIconModule,
    MatAutocompleteModule,
    HttpClientModule,
    MatCardModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    MatMenuModule,
    MatTableModule,
    MatTabsModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSortModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatDialogModule,
    MatTreeModule,
    MatTooltipModule,
    MatExpansionModule,
    MatListModule,
    MatSidenavModule,
    AgGridModule,
    AngularSplitModule,
    MatDatepickerModule,
    NgApexchartsModule,
    CanvasJSAngularChartsModule,
    CodeEditorModule.forRoot({
    //  baseUrl: 'assets/monaco',
    }),
    MatTree,
    MatTreeNode
],
  providers: [
    AuthGuard,
    provideAnimationsAsync(),
    provideNativeDateAdapter(),

    {
      provide: HTTP_INTERCEPTORS,
      useClass: TokenInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
