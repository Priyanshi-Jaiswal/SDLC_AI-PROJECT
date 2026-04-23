import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, map } from 'rxjs';
import { DocumentNode } from './shared/file-selection.service';

interface DeviceFiles {
  [deviceName: string]: string[];
}

interface LogContentResponse {
  message: string;
}

interface GenerateInsightsRequest {
  filelist: string[];
  prompt: string;
  type: string;
  project: string;
}

interface GenerateInsightsResponse {
  response: string;
}

interface CreateGitProjectRequest {
  title: string;
  description: string;
  url: string;
  user: string;
  token: string;
}

export interface GitDirectoryNode {
  name: string;
  type: 'directory' | 'file' | 'error';
  path?: string;
  children?: GitDirectoryNode[];
  message?: string;
}

export interface GeneratedContent {
  content: string;
  type: 'code' | 'text';
  language?: string;
}

interface GenerateIacFileRequest {
  prompt: string;
  project: string;
  context_file_content?: string;
  context_file_name?: string;
  context_file_path_in_project?: string;
}

export interface GenerateIacFileResponse {
  generated_code: GeneratedContent;
  suggested_file_path: GeneratedContent;
  explanation: GeneratedContent;
}

interface CreateFolderRequest {
  parent_directory_path: string;
  folder_name: string;
}

interface CreateFileRequest {
  parent_directory_path: string;
  file_name: string;
  content?: string;
}

interface DeleteItemRequest {
  item_path: string;
}

interface BackendMessageResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class AppService {

  // NOTE: This user getter is strictly for UI display purposes now.
  // It is NOT used for API Authentication (The Token handles that).
  get user(): string {
    return sessionStorage.getItem('user') || '';
  }

  private sideNav = new BehaviorSubject<any>('');
  private userStory = new BehaviorSubject<any>('');

  private _projectTreeUpdated = new Subject<void>();
  projectTreeUpdated$ = this._projectTreeUpdated.asObservable();

  userStoryData = this.userStory.asObservable();
  sideNavData = this.sideNav.asObservable();

  constructor(private http: HttpClient) { }

  private baseUrl = '/api';

  isAuthenticated() {
    return !!this.user;
  }

  getUser() {
    return this.user;
  }

  sideNavShowEvent(navData: any) {
    this.sideNav.next(navData);
  }

  userStoryDataShowEvent(story: any) {
    this.userStory.next(story);
  }

  // --- DASHBOARD / WORKSPACE ---
  // Removed "this.user" from URLs because Token handles context

  getCount() {
    const url = this.baseUrl + "/dashboard";
    return this.http.get(url);
  }

  getExecutionStatus() {
    const url = this.baseUrl + "/executionStatus";
    return this.http.get(url);
  }

  getAllExecutionStatus() {
    const url = this.baseUrl + "/allExecutionStatus";
    return this.http.get(url);
  }

  getBugStatus() {
    const url = this.baseUrl + "/bug";
    return this.http.get(url);
  }


  // --- ASK ME ---
  askMe(query: any) {
    const url = this.baseUrl + "/ask";
    return this.http.post(url, query);
  }

  feedback(data: any) {
    const url = this.baseUrl + "/feedback_api";
    return this.http.post(url, data);
  }

  // --- PROJECTS ---
  // UPDATED: Removed user from path. Token determines user/tenant.

  getProjectData() {
    // GET /api/projects
    const url = this.baseUrl + "/projects";
    return this.http.get(url);
  }

  createProject(data: any) {
    // POST /api/projects
    const url = this.baseUrl + "/projects";
    return this.http.post(url, data);
  }

  updateProject(data: any, id: any) {
    // PUT /api/projects/:id
    const url = this.baseUrl + "/projects/" + id;
    return this.http.put(url, data);
  }

  deleteProject(id: any) {
    // DELETE /api/projects/:id
    const url = this.baseUrl + "/projects/" + id;
    return this.http.delete(url);
  }

  loadProjectDetails(id: any) {
    // GET /api/projects/:id
    const url = this.baseUrl + "/projects/" + id;
    return this.http.get(url);
  }

  fetchJiraProject() {
    const url = this.baseUrl + "/jira/projects/";
    return this.http.get(url);
  }

  getProjectdata(data: any) {
    const url = this.baseUrl + "/projectData";
    return this.http.post(url, data);
  }

  // --- REQUIREMENTS ---

  getRequirementsHierarchy(brId: string) {
    const url = this.baseUrl + "/hierarchy/" + brId;
    return this.http.get(url);
  }

  createDesignDocument(payload: any) {
    const url = this.baseUrl + "/create-design-doc";
    return this.http.post(url, payload);
  }

  updateDesignDocument(payload: { doc_id: string, updated_content: string }) {
    const url = this.baseUrl + "/update-design-doc"
    return this.http.post(url, payload);
  }

  listDesignDocuments(): Observable<any[]> {
    const url = this.baseUrl + "/list-design-docs"
    return this.http.get<any[]>(url);
  }

  viewHtmlContent(filename: string): Observable<string> {
    return this.http.get(`${this.baseUrl}/view-html-content/${filename}`, {
      responseType: 'text'
    });
  }

  downloadDesignDocument(filename: string): Observable<Blob> {
    const url = this.baseUrl + "/download-docx/" + filename;
    return this.http.get(url, {
      responseType: 'blob'
    });
  }

  deleteDesignDocument(docId: string): Observable<any> {
    const url = this.baseUrl + "/delete-design-doc/" + docId;
    return this.http.delete(url);
  }

  // --- BUSINESS REQUIREMENTS ---

  getBusinessRequirements() {
    const url = this.baseUrl + "/business-requirements";
    return this.http.get(url);
  }

  createBusinessRequirement(data: any) {
    const url = this.baseUrl + "/business-requirements";
    return this.http.post(url, data);
  }

  generateFunctionalRequirements(brId: string): Observable<any> {
    const url = this.baseUrl + "/generate/requirements";
    const payload = { br_id: brId };
    return this.http.post(url, payload);
  }

  deleteBusinessRequirement(brId: string): Observable<any> {
    const url = this.baseUrl + "/business-requirements/" + brId;
    return this.http.delete(url);
  }


  getTestCasesBySingleBR(brId: string) {
    // Matches Python: /api/testcases/br/<br_id>
    return this.http.get(`${this.baseUrl}/testcases/br/${brId}`);
  }

  getMultipleTestCasesByBR(payload: any) {
    // Matches Python: /api/testcases/br (POST)
    return this.http.post(`${this.baseUrl}/testcases/br`, payload);
  }

  getFunctionalRequirements(brId: string): Observable<any> {
    const url = this.baseUrl + "/functional-requirements/" + brId;
    return this.http.get(url);
  }

  getAllFunctionalRequirements(): Observable<any> {
    const url = this.baseUrl + "/functional-requirements";
    return this.http.get(url);
  }

  updateBusinessRequirement(br_id: string, payload: any): Observable<any> {
    const url = this.baseUrl + "/business-requirements/" + br_id;
    return this.http.put(url, payload);
  }

  createFunctionalRequirement(brId: string, data: any) {
    const url = this.baseUrl + "/functional-requirements/" + brId;
    return this.http.post(url, data);
  }

  updateFunctionalRequirement(brId: string, data: any) {
    const url = this.baseUrl + "/functional-requirements/" + brId;
    return this.http.put(url, data);
  }

  deleteFunctionalRequirement(brId: string, reqId: string) {
    const options = {
      body: {
        req_id: reqId
      }
    };
    const url = this.baseUrl + "/functional-requirements/" + brId;
    return this.http.delete(url, options);
  }

  generateUserStories(brId: string, reqId: string): Observable<any> {
    const url = this.baseUrl + "/generate/userstories";
    const payload = { br_id: brId, req_id: reqId };
    return this.http.post(url, payload);
  }

  getUserStoriesByFR(reqId: string) {
    const url = this.baseUrl + "/userstories/fr/" + reqId;
    return this.http.get(url);
  }


  getTestCasesByFR(reqId: string) {
    return this.http.get(`${this.baseUrl}/testcases/fr/${reqId}`);
  }

  getMultipleTestCasesByFR(payload: any) {
    return this.http.post(`${this.baseUrl}/testcases/fr`, payload);
  }
  // --- EPICS ---

  getEpics() {
    // GET /api/epic
    const url = this.baseUrl + "/epic";
    return this.http.get(url);
  }

  getEpicsForProject(projectId: string) {
    // GET /api/epic/:projectId
    const url = this.baseUrl + "/epic/" + projectId;
    return this.http.get(url);
  }

  createEpic(data: any) {
    // POST /api/epic
    const url = this.baseUrl + "/epic";
    return this.http.post(url, data);
  }

  updateEpic(data: any, epicId: string) {
    // PUT /api/epic/:id
    const url = this.baseUrl + "/epic/" + epicId;
    return this.http.put(url, data);
  }

  deleteEpic(epicId: string) {
    // DELETE /api/epic/:id
    const url = this.baseUrl + "/epic/" + epicId;
    return this.http.delete(url);
  }

  // --- USER STORIES ---

  getUserStory() {
    const url = this.baseUrl + "/userstory";
    return this.http.get(url);
  }

  getAllUserStories() {
    const url = this.baseUrl + "/userstories";
    return this.http.get(url);
  }

  getUserStoryForProject(project: any) {
    const url = this.baseUrl + "/userstory/" + project;
    return this.http.get(url);
  }

  loadUserStory(uId: any) {
    // Assuming backend is now /testcases/:id
    const url = this.baseUrl + "/testcases/" + uId;
    return this.http.get(url);
  }

  loadSingleTestCase(tcid: any) {
    const url = this.baseUrl + "/testcase/detail/" + tcid;
    return this.http.get(url);
  }

  getMultipleUserstory(data: any) {
    const url = this.baseUrl + "/testcases";
    return this.http.post(url, data);
  }

  deleteUserStory(id: any) {
    const url = this.baseUrl + "/userstory/" + id;
    return this.http.delete(url);
  }

  createUserStory(data: any) {
    const url = this.baseUrl + "/userstory";
    return this.http.post(url, data);
  }

  updateUserStory(data: any, id: any) {
    const url = this.baseUrl + "/userstory/" + id;
    return this.http.put(url, data);
  }

  fetchJiraUserStory(projectKey: any) {
    const url = this.baseUrl + "/jira/userstory/" + projectKey;
    return this.http.get(url);
  }

  // --- REPORT ---
  report(data: any) {
    const url = this.baseUrl + "/report";
    return this.http.post(url, data);
  }

  // --- TESTBED ---
  getDevices() {
    const url = "assets/Devices.json"
    return this.http.get(url);
  }

  addTestbedData(data: any) {
    const url = this.baseUrl + "/testbed";
    return this.http.post(url, data);
  }

  getTestbedData() {
    const url = this.baseUrl + "/testbed";
    return this.http.get(url);
  }

  updateTestbedData(data: any, id: any) {
    const url = this.baseUrl + "/testbed/" + id;
    return this.http.put(url, data);
  }

  deleteTestbedData(id: any) {
    const url = this.baseUrl + "/testbed/" + id;
    return this.http.delete(url);
  }

  getAllTestcases() {
    const url = this.baseUrl + "/testcases";
    return this.http.get(url);
  }

  deleteTestCases(testCaseId: string) {
    const url = this.baseUrl + "/testcases/" + testCaseId;
    return this.http.delete(url);
  }

  getTestCasesByUserStory(usId: string) {
    const url = this.baseUrl + "/testcases/userstory/" + usId;
    return this.http.get(url);
  }

  // --- TESTCASE MANAGEMENT ---
  getAnswer(query: any, type: any) {
    const url = this.baseUrl + "/ask/tm/" + type;
    return this.http.post(url, query);
  }

  execute(obj: any) {
    const url = this.baseUrl + "/execute";
    return this.http.post(url, obj);
  }

  rca(obj: any) {
    const url = this.baseUrl + "/tsoutput";
    return this.http.post(url, obj);
  }

  deleteTestCase(tc_id: any) {
    const url = this.baseUrl + "/userstory/tc/" + tc_id;
    return this.http.delete(url);
  }

  // --- JIRA ---
  createJira(data: any) {
    const url = this.baseUrl + "/jira";
    return this.http.post(url, data)
  }

  updateJira(data: any, jiraId: any) {
    const url = this.baseUrl + "/jira/" + jiraId;
    return this.http.put(url, data)
  }

  createChildJira(data: any) {
    const url = this.baseUrl + "/jira/createchild";
    return this.http.post(url, data)
  }

  updateChildJira(data: any) {
    const url = this.baseUrl + "/jira/updatechild";
    return this.http.put(url, data)
  }

  // --- JIRA SETTINGS ---
  getFormData() {
    const url = this.baseUrl + "/settings/jira";
    return this.http.get(url);
  }

  addFormData(data: any) {
    const url = this.baseUrl + "/settings/jira";
    return this.http.put(url, data);
  }

  EditFormData(data: any) {
    const url = this.baseUrl + "/settings/jira";
    return this.http.put(url, data);
  }

  deleteFormData(rowId: any) {
    const url = this.baseUrl + "/settings/jira/" + rowId;
    return this.http.delete(url);
  }

  // --- FILE UPLOAD ---
  uploadFile(data: any, projectName: any) {
    // /upload/:projectName
    const url = this.baseUrl + "/upload/" + projectName;
    return this.http.post(url, data)
  }

  generateRequirements(projectName: string, fileName: string) {
    // Replace with your actual base URL if different
    const url = this.baseUrl + "/extract-requirements/" + projectName + "/" + fileName;
    return this.http.post(url, {});
  }

  getFileList() {
    const url = this.baseUrl + "/files";
    return this.http.get(url);
  }

  downloadFile(projectName: any, fileName: any) {
    // /download/:projectName/:fileName
    const url = this.baseUrl + "/download/" + projectName + "/" + fileName;
    return this.http.get(url, { responseType: 'blob' });
  }

  runIngest(projectName: any, fileName: any) {
    // /ingest/:projectName/:fileName
    const url = this.baseUrl + "/ingest/" + projectName + "/" + fileName;
    return this.http.post(url, fileName);
  }

  deleteFile(projectName: string, filename: string) {
    const url = this.baseUrl + "/delete/" + projectName + "/" + filename;
    return this.http.delete(url);
  }

  getTestDeviceLogs(): Observable<DeviceFiles> {
    const url = this.baseUrl + `/insight/files`;
    return this.http.get<DeviceFiles>(url);
  }

  getLogContent(user: string, directory: string, filename: string): Observable<string> {
    // Note: Kept directory and filename, removed user from URL
    const url = this.baseUrl + `/insight/log/${directory}/${filename}`;
    return this.http.get<LogContentResponse>(url).pipe(
      map(response => response.message)
    );
  }

  generateInsights(prompt: string, filelist: string[], insightType: string, project: string): Observable<GenerateInsightsResponse> {
    const url = this.baseUrl + `/insights/generate`;
    const body: GenerateInsightsRequest = {
      filelist: filelist,
      prompt: prompt,
      type: insightType,
      project: project
    };
    return this.http.post<GenerateInsightsResponse>(url, body);
  }

  // --- IAC (INFRASTRUCTURE AS CODE) ---

  getGitProjectData(): Observable<{ response: DocumentNode[] }> {
    const url = `${this.baseUrl}/iac/dir`;
    return this.http.get<GitDirectoryNode>(url).pipe(
      map(gitNode => {
        const responseArray: DocumentNode[] = [];
        if (gitNode && gitNode.type === 'directory' && gitNode.children) {
          return { response: this.mapGitStructureToDocumentNodes(gitNode.children || [], null) };
        } else if (gitNode && gitNode.type === 'directory') {
          return { response: this.mapGitStructureToDocumentNodes([gitNode], null) };
        }
        return { response: [] };
      })
    );
  }

  private mapGitStructureToDocumentNodes(gitNodes: GitDirectoryNode[], currentProjectRootName: string | null): DocumentNode[] {
    return gitNodes.map(gitNode => {
      const fullPathInProject = gitNode.path;
      let nodeProjectRootName: string;
      let isNodeAProjectRoot = false;

      if (currentProjectRootName !== null) {
        nodeProjectRootName = currentProjectRootName;
      } else {
        nodeProjectRootName = gitNode.name;
        isNodeAProjectRoot = true;
      }

      const docNode: DocumentNode = {
        id: 'node-' + (fullPathInProject || gitNode.name) + '-' + Math.random().toString(36).substring(2, 9),
        name: gitNode.name,
        type: gitNode.type === 'directory' ? 'folder' : 'file',
        fullPathInProject: fullPathInProject,
        projectRootName: nodeProjectRootName,
        isProject: isNodeAProjectRoot,
        content: undefined,
        children: gitNode.children && gitNode.children.length > 0 ?
          this.mapGitStructureToDocumentNodes(gitNode.children, nodeProjectRootName) :
          (gitNode.type === 'directory' ? [] : undefined),
      };
      return docNode;
    });
  }

  generateIacFile(
    prompt: string,
    effectiveProjectName: string,
    fileContent: string | null = null,
    fileName: string | null = null,
    filePathInProject: string | null = null
  ): Observable<GenerateIacFileResponse> {

    // Removed User Check because Interceptor handles 401
    const url = `${this.baseUrl}/iac/llm`;

    const body: GenerateIacFileRequest = {
      prompt: prompt,
      project: effectiveProjectName
    };

    if (fileContent !== null) {
      body.context_file_content = fileContent;
    }
    if (fileName !== null) {
      body.context_file_name = fileName;
    }
    if (filePathInProject !== null) {
      body.context_file_path_in_project = filePathInProject;
    }

    console.log("AppService: Sending LLM request with body:", body);
    return this.http.post<GenerateIacFileResponse>(url, body);
  }

  // saveFile(fullPathInProject: string, fileContent: string): Observable<any> {
  //   const url = `${this.baseUrl}/iac/save-file`; 
  //   const body = {
  //     path: fullPathInProject,
  //     content: fileContent
  //   };
  //   return this.http.post(url, body);
  // }

  saveFile(projectRootName: string, fullPathInProject: string, fileContent: string): Observable<any> {
    const url = `${this.baseUrl}/iac/save`;
    const body = {
      project: projectRootName,
      path: fullPathInProject,
      content: fileContent
    };
    return this.http.post(url, body);
  }

  // saveGeneratedFile(
  //   projectRootName: string,
  //   fullPathInProject: string,
  //   fileContent: string
  // ): Observable<any> {
  //   const url = `${this.baseUrl}/iac/save`; 
  //   const body = {
  //     project: projectRootName, 
  //     path: fullPathInProject,
  //     content: fileContent
  //   };
  //   return this.http.post(url, body);
  // }

  saveGeneratedFile(project: string, path: string, content: string): Observable<any> {
    return this.saveFile(project, path, content);
  }

  notifyProjectTreeUpdated(): void {
    this._projectTreeUpdated.next();
  }

  getIacFileContent(absoluteFilePath: string): Observable<string> {
    const url = `${this.baseUrl}/iac/file`;
    const params = new HttpParams().set('path', absoluteFilePath);

    return this.http.get<{ message: string }>(url, { params: params }).pipe(
      map(response => response.message)
    );
  }

  getUserIacFiles(): Observable<GitDirectoryNode> {
    const url = `${this.baseUrl}/iac/dir`;
    return this.http.get<GitDirectoryNode>(url);
  }

  createProjectFromGit(projectData: any): Observable<GitDirectoryNode> {
    const url = `${this.baseUrl}/projects/git`;
    return this.http.post<GitDirectoryNode>(url, projectData);
  }

  // createProjectFromGit(projectData: any): Observable<GitDirectoryNode> {
  //   const url = `${this.baseUrl}/projects/git`;
  //   const body = {
  //     title: projectData.project_name,
  //     description: projectData.project_description,
  //     url: projectData.git_url,
  //     user: projectData.git_username,
  //     token: projectData.git_token
  //   };
  //   return this.http.post<GitDirectoryNode>(url, body);
  // }

  // createFolder(parentDirectoryPath: string, folderName: string): Observable<BackendMessageResponse> {
  //   const url = `${this.baseUrl}/iac/folder`;
  //   const body: CreateFolderRequest = {
  //     parent_directory_path: parentDirectoryPath,
  //     folder_name: folderName
  //   };
  //   console.log('AppService: Sending createFolder request with body:', body);
  //   return this.http.post<BackendMessageResponse>(url, body);
  // }

  // createFile(parentDirectoryPath: string, fileName: string, content: string = ''): Observable<BackendMessageResponse> {
  //   const url = `${this.baseUrl}/iac/file`;
  //   const body: CreateFileRequest = {
  //     parent_directory_path: parentDirectoryPath,
  //     file_name: fileName,
  //     content: content
  //   };
  //   console.log('AppService: Sending createFile request with body:', body);
  //   return this.http.post<BackendMessageResponse>(url, body);
  // }

  // deleteItem(itemPath: string): Observable<BackendMessageResponse> {
  //   const url = `${this.baseUrl}/iac/item`;
  //   const body: DeleteItemRequest = {
  //     item_path: itemPath
  //   };
  //   console.log('AppService: Sending deleteItem request with body:', body);
  //   return this.http.request<BackendMessageResponse>('delete', url, { body: body });
  // }

  createFolder(parentPath: string, name: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/iac/folder`, {
      parent_directory_path: parentPath,
      folder_name: name
    });
  }

  createFile(parentPath: string, name: string, content: string = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}/iac/file`, {
      parent_directory_path: parentPath,
      file_name: name,
      content: content
    });
  }

  deleteItem(itemPath: string): Observable<BackendMessageResponse> {
    const url = `${this.baseUrl}/iac/item`;
    return this.http.request<BackendMessageResponse>('delete', url, {
      body: { item_path: itemPath }
    });
  }

  getAllUserProjects(): Observable<any[]> {
    return this.http.get<any>(`${this.baseUrl}/iac/projects`).pipe(
      map(response => response.projects || [])
    );
  }

  // Get the tree structure for a specific project
  getProjectStructure(projectId: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/iac/projects/${projectId}/structure`).pipe(
      map(response => response.structure || [])
    );
  }

  // cloneProject(data: any): Observable<any> {
  //   // Matches the URL in your Section 9 Blueprint
  //   return this.http.post<any>(`${this.baseUrl}/iac/project/clone`, {
  //     git_url: data.gitUrl,
  //     local_workspace_name: data.projectName,
  //     github_username: data.username,
  //     personal_access_token: data.token
  //   });
  // }

  // createNewProject(data: any): Observable<any> {
  //   return this.http.post<any>(`${this.baseUrl}/iac/project/new`, {
  //     project_name: data.projectName,
  //     description: data.projectDescription || 'Created via Genesis 2.0',
  //     visibility: data.isPrivate ? 'private' : 'public',
  //     github_username: data.username,
  //     personal_access_token: data.token
  //   });
  // }

  // app.service.ts

  // Clone Existing
  cloneProject(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/iac/project/clone`, {
      git_url: data.gitUrl,
      local_workspace_name: data.projectName,
      personal_access_token: data.token // Username is now optional/fetched by backend
    });
  }

  // Create New
  createNewProject(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/iac/project/new`, {
      project_name: data.projectName,
      description: data.projectDescription,
      is_private: data.isPrivate,     // Mapped to backend data.get('is_private')
      add_readme: data.initReadme,    // Mapped to backend data.get('add_readme')
      personal_access_token: data.token
    });
  }

  runScan(targets: string): Observable<any> {
    const url = `${this.baseUrl}/metatron/scan`;
    return this.http.post<any>(url, { targets });
  }

  getMetatronHistory(): Observable<any> {
    return this.http.get(`${this.baseUrl}/metatron/reports`);
  }

  getMetatronReportById(reportId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/metatron/reports/${reportId}`);
  }

  exportMetatronPDF(reportId: string): Observable<Blob> {
    const url = `${this.baseUrl}/metatron/export/pdf/${reportId}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  exportMetatronExcel(reportId: string): Observable<Blob> {
    const url = `${this.baseUrl}/metatron/export/excel/${reportId}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  metatronChat(payload: { report_id: string, tool: string, vuln_name: string, message: string }): Observable<any> {
    const url = `${this.baseUrl}/metatron/chat`;
    return this.http.post<any>(url, payload);
  }
}
