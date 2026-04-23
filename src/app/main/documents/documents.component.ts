// import { Component, ChangeDetectorRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
// import { MatMenuTrigger } from '@angular/material/menu';
// import { MatTreeFlatDataSource, MatTreeFlattener } from '@angular/material/tree';
// import { FlatTreeControl } from '@angular/cdk/tree';
// import { MatDialog } from '@angular/material/dialog';
// import { AddProjectComponent, ProjectData } from './add-project/add-project.component';
// import { AddChildItemDialogComponent, NewChildItemData } from './add-child-item-dialog/add-child-item-dialog.component';
// import { FileSelectionService, DocumentNode } from '../../shared/file-selection.service';
// import { AppService, GitDirectoryNode } from '../../app.service';
// import { Subscription } from 'rxjs';

// interface FlatDocumentNode extends DocumentNode {
//   expandable: boolean;
//   level: number;
// }

// @Component({
//   selector: 'app-documents',
//   templateUrl: './documents.component.html',
//   styleUrl: './documents.component.scss',
// })
// export class DocumentsComponent implements OnInit, OnDestroy {
//   allTreeData: DocumentNode[] = [];

//   searchTerm: string = '';


//   private _transformer = (node: DocumentNode, level: number): FlatDocumentNode => {
//     const expandable = !!node.children && node.children.length > 0;

//     const flatNode: FlatDocumentNode = {
//       expandable: expandable,
//       name: node.name,
//       level: level,
//       type: node.type,
//       content: node.content,
//       id: node.id,
//       isProject: node.isProject,
//       creationType: node.creationType,
//       gitUrl: node.gitUrl,
//       gitUsername: node.gitUsername,
//       gitToken: node.gitToken,
//       gitDescription: node.gitDescription,
//       projectRootName: node.projectRootName,
//       fullPathInProject: node.fullPathInProject,
//     };
//     return flatNode;
//   };

//   treeControl = new FlatTreeControl<FlatDocumentNode>(
//     node => node.level,
//     node => node.expandable,
//   );

//   treeFlattener = new MatTreeFlattener(
//     this._transformer,
//     node => node.level,
//     node => node.expandable,
//     node => node.children,
//   );

//   dataSource = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);

//   @ViewChild('folderContextMenu') contextMenu!: MatMenuTrigger;
//   contextMenuPosition = { x: '0px', y: '0px' };
//   rightClickedNode!: FlatDocumentNode;

//   private projectTreeUpdateSubscription!: Subscription;

//   constructor(
//     private fileSelectionService: FileSelectionService,
//     public dialog: MatDialog,
//     private cdr: ChangeDetectorRef,
//     private appService: AppService
//   ) { }

//   ngOnInit(): void {
//     this.fetchProjectsFromBackend();

//     this.projectTreeUpdateSubscription = this.appService.projectTreeUpdated$.subscribe(() => {
//       console.log('DocumentsComponent: Project tree update event received. Refreshing tree...');
//       this.fetchProjectsFromBackend();
//     });
//   }

//   ngOnDestroy(): void {
//     if (this.projectTreeUpdateSubscription) {
//       this.projectTreeUpdateSubscription.unsubscribe();
//     }
//   }

//   // --- PREDICATES FOR HTML TEMPLATE ---
//   isFile = (_: number, node: FlatDocumentNode) => node.type === 'file';
//   // isFolder = (_: number, node: FlatDocumentNode) => node.type === 'folder' || node.isProject;
//   // hasChild = (_: number, node: FlatDocumentNode) => node.expandable;
//   hasChild = (_: number, node: FlatDocumentNode) => node.type === 'folder' || node.isProject;
  
//   selectNode(node: FlatDocumentNode): void {
//     if (node.type === 'file') {
//       const actualNode = this.findNodeById(this.allTreeData, node.id);

//       if (actualNode && actualNode.fullPathInProject) {
//         console.log(`--- Selecting File ---`);
//         console.log(`File Name: ${actualNode.name}`);
//         console.log(`fullPathInProject for backend: ${actualNode.fullPathInProject}`);
//         console.log(`Project Root Name: ${actualNode.projectRootName}`);
//         console.log(`----------------------`);

//         this.appService.getIacFileContent(actualNode.fullPathInProject).subscribe({
//           next: (content: string) => {
//             console.log('File content fetched successfully.');
//             actualNode.content = content;
//             node.content = content;

//             this.fileSelectionService.selectFile(actualNode);
//             this.cdr.detectChanges();
//           },
//           error: (error: any) => {
//             console.error('Error fetching file content:', error);
//             const errorMessage = `// Error loading content for ${actualNode.name}: ${error.error?.message || error.message || 'Unknown error'}. Please ensure backend pathing is correct.`;
//             actualNode.content = errorMessage;
//             node.content = errorMessage;
//             this.fileSelectionService.selectFile(actualNode);
//             this.cdr.detectChanges();
//           }
//         });
//       } else if (actualNode) {
//         console.log(`Selecting local/static file: ${actualNode.name}. Content might not be fetched from backend.`);
//         this.fileSelectionService.selectFile(actualNode);
//       } else {
//         console.warn('Selected file node not found in allTreeData or missing path info.', node);
//       }
//     } else if (node.type === 'folder' || node.isProject) {
//       this.fileSelectionService.selectFile(node);
//       console.log(`Selected folder/project: ${node.name}. No specific file content for LLM by default.`);
//     }
//   }

//   private fetchProjectsFromBackend(): void {
//     const currentUser = this.appService.getUser();
//     if (!currentUser) {
//       console.warn('No user found, cannot fetch projects from backend.');
//       this.allTreeData = [];
//       this.dataSource.data = [];
//       this.cdr.detectChanges();
//       return;
//     }


//     this.appService.getUserIacFiles().subscribe({
//       next: (response: GitDirectoryNode) => {
//         console.log('Projects fetched successfully from backend. Raw response:', response);
//         let mappedNodes: DocumentNode[] = [];

//         if (response && response.type === 'directory' && response.children) {
//           mappedNodes = this.mapGitStructureToDocumentNodes(response.children, null);
//         } else if (response && response.type === 'directory' && response.path) {
//           mappedNodes = this.mapGitStructureToDocumentNodes([response], null);
//         } else {
//           console.warn('Backend did not return a valid directory structure or a single project. Response:', response);
//           mappedNodes = [];
//         }

//         // if (response && response.type === 'directory') {
//         //   // If the response is the project itself, wrap it in an array
//         //   // and pass null as currentProjectRootName to trigger isProject = true
//         //   mappedNodes = this.mapGitStructureToDocumentNodes([response], null);
//         // }
//       //  else {
//       //     mappedNodes = [];
//       //   }

//         this.allTreeData = mappedNodes;
//         this.dataSource.data = mappedNodes;
//         this.filterTree();
//         this.cdr.detectChanges();
//       },

//     //   this.allTreeData = mappedNodes;

//     //   setTimeout(() => {
//     //     this.filterTree();
//     //     this.cdr.detectChanges();
//     //   }, 0);
//     // },
//       error: (error: any) => {
//         console.error('Error fetching projects from backend:', error);
//         this.allTreeData = [{
//           id: 'error-node',
//           name: `Error loading projects: ${error.error?.message || error.message || 'Unknown network error'}`,
//           type: 'file',
//           isProject: false,
//           content: `Failed to load projects. Check console for details.`,
//           // iconName: 'error_outline',
//           fullPathInProject: '',
//           projectRootName: ''
//         }];
//         this.filterTree();
//         this.cdr.detectChanges();
//       }
//     });
//   }


//   addFileOrFolder(): void {
//     const dialogRef = this.dialog.open(AddProjectComponent, {
//       width: '600px',
//       panelClass: 'custom-dialog-container',
//       disableClose: true
//     });

//     dialogRef.afterClosed().subscribe((result: ProjectData | undefined) => {
//       if (result) {
//         console.log('Attempting to create project via Git API with data:', result);

//         const gitProjectData = {
//           title: result.projectName,
//           description: result.projectDescription,
//           url: result.gitUrl,
//           user: result.username,
//           token: result.token
//         };

//         this.appService.createProjectFromGit(gitProjectData).subscribe({
//           next: (response: GitDirectoryNode) => {
//             console.log('Project created successfully from Git API. Response:', response);

//             if (response.type === 'error') {
//               console.error(`Error creating project: ${response.message || 'Unknown backend error'}`);
//               // alert(`Error creating project: ${response.message || 'Unknown backend error'}`);
//               this.showDialogMessage(`Error creating project: ${response.message || 'Unknown backend error'}`);
//               return;
//             }

//             const newProjectRootPath = response.path;

//             if (!newProjectRootPath) {
//               console.error('Backend did not return a path for the newly created project.');
//               // alert('Project created but path not returned. Tree may not update correctly.');
//               this.showDialogMessage('Project created but path not returned. Tree may not update correctly.');

//               return;
//             }

//             const mappedNewProjects = this.mapGitStructureToDocumentNodes([response], null);
//             if (mappedNewProjects.length > 0) {
//               const newProject = mappedNewProjects[0];
//               newProject.isProject = true;
//               newProject.creationType = 'git-clone';
//               newProject.gitUrl = result.gitUrl;
//               newProject.gitUsername = result.username;
//               newProject.gitToken = result.token;
//               newProject.gitDescription = result.projectDescription;


//               this.allTreeData.unshift(newProject);
//               this.filterTree();

//               setTimeout(() => {
//                 const foundNode = this.treeControl.dataNodes.find(node => node.id === newProject.id);
//                 if (foundNode) {
//                   this.treeControl.expand(foundNode);
//                   // alert(`Project '${newProject.name}' cloned successfully!`);
//                   this.showDialogMessage(`Project '${newProject.name}' cloned successfully!`);
//                 }
//               }, 100);
//             } else {
//               // alert('Project cloned but no valid structure received.');
//               this.showDialogMessage('Project cloned but no valid structure received.');
//             }
//             this.cdr.detectChanges();
//           },
//           error: (error: any) => {
//             console.error('Error creating project from Git API:', error);
//             const errorMessage = error.error && error.error.error ? error.error.error : error.message || 'Unknown error';
//             // alert(`Failed to create project "${result.projectName}": ${errorMessage}`);
//             this.showDialogMessage(`Failed to create project "${result.projectName}": ${errorMessage}`);
//           }
//         });

//       } else {
//         console.log('Project creation dialog cancelled or no data returned.');
//       }
//     });
//   }


//   private mapGitStructureToDocumentNodes(gitNodes: GitDirectoryNode[], currentProjectRootName: string | null): DocumentNode[] {
//     console.log(`[mapGitStructureToDocumentNodes] Mapping. Input gitNodes:`, gitNodes, `Current Project Root (from parent call): ${currentProjectRootName}`);

//     return gitNodes.map(gitNode => {
//       const fullPathInProject = gitNode.path;
//       let nodeProjectRootName: string;
//       let isNodeAProjectRoot = false;


//       if (currentProjectRootName !== null) {
//         nodeProjectRootName = currentProjectRootName;
//       } else {
//         nodeProjectRootName = gitNode.name;
//         isNodeAProjectRoot = true;
//       }

//       const docNode: DocumentNode = {
//         id: 'node-' + (fullPathInProject || gitNode.name) + '-' + Math.random().toString(36).substring(2, 9),
//         // id: 'node-' + (fullPathInProject || gitNode.name),
//         name: gitNode.name,
//         type: gitNode.type === 'directory' ? 'folder' : 'file',
//         fullPathInProject: fullPathInProject,
//         projectRootName: nodeProjectRootName,
//         isProject: isNodeAProjectRoot,
//         // content: undefined,
//         children: gitNode.children && gitNode.children.length > 0 ?
//           this.mapGitStructureToDocumentNodes(gitNode.children, nodeProjectRootName) :
//           (gitNode.type === 'directory' ? [] : undefined),
//       };
//       console.log(`[mapGitStructureToDocumentNodes] Mapped Node: Name='${docNode.name}', Type='${docNode.type}', Path='${docNode.fullPathInProject}', ProjectRootName='${docNode.projectRootName}', IsProject: ${docNode.isProject}`);
//       return docNode;
//     });
//   }

//   private findNodeById(nodes: DocumentNode[], id: string): DocumentNode | undefined {
//     for (const node of nodes) {
//       if (node.id === id) {
//         return node;
//       }
//       if (node.children) {
//         const found = this.findNodeById(node.children, id);
//         if (found) {
//           return found;
//         }
//       }
//     }
//     return undefined;
//   }


//   onNewFolder(parentNode: FlatDocumentNode): void {
//     if (!parentNode) { return; }
//     if (parentNode.type === 'file') {
//       console.warn('Cannot add a folder to a file.');
//       this.showDialogMessage('You can only add a folder inside another folder or project.');
//       return;
//     }

//     const dialogRef = this.dialog.open(AddChildItemDialogComponent, {
//       width: '600px',
//       disableClose: true,
//       data: { parentName: parentNode.name, itemType: 'folder' }
//     });

//     dialogRef.afterClosed().subscribe((result: NewChildItemData | undefined) => {
//       if (result && result.name) {
//         const parentFullPath = parentNode.fullPathInProject || ''; // Ensure it's a string
//         const folderName = result.name;

//         this.appService.createFolder(parentFullPath, folderName).subscribe({
//           next: (response) => {
//             console.log('Folder created successfully on backend:', response.message);
//             // After successful backend creation, add to local tree and refresh
//             const newItemId = 'child-folder-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
//             const newFullPath = parentFullPath ? `${parentFullPath}/${folderName}` : folderName;
//             const projectRootName = parentNode.isProject ? parentNode.name : parentNode.projectRootName;

//             const newFolder: DocumentNode = {
//               id: newItemId,
//               name: folderName,
//               type: 'folder',
//               children: [],
//               fullPathInProject: newFullPath,
//               projectRootName: projectRootName,
//             };
//             this._addChildToNode(parentNode.id, newFolder);
//             this.showDialogMessage(`Folder '${folderName}' created successfully.`);
//           },
//           error: (error) => {
//             console.error('Error creating folder on backend:', error);
//             const errorMessage = error.error?.message || error.message || 'Unknown error';
//             this.showDialogMessage(`Failed to create folder '${folderName}': ${errorMessage}`);
//           }
//         });
//       } else {
//         console.log('New Folder dialog cancelled or name not provided.');
//       }
//     });
//   }


//   onNewFile(parentNode: FlatDocumentNode): void {
//     if (!parentNode) { return; }

//     if (parentNode.type === 'file') {
//       console.warn('Cannot add a file to a file.');
//       this.showDialogMessage('You can only add a file inside a folder or project.');
//       return;
//     }

//     const dialogRef = this.dialog.open(AddChildItemDialogComponent, {
//       width: '600px',
//       disableClose: true,
//       data: { parentName: parentNode.name, itemType: 'file' }
//     });

//     dialogRef.afterClosed().subscribe((result: NewChildItemData | undefined) => {
//       if (result && result.name) {
//         const parentFullPath = parentNode.fullPathInProject || ''; // Ensure it's a string
//         const fileName = result.name;
//         const initialContent = `// New file: ${fileName}. Add your content here.\n\n`;

//         this.appService.createFile(parentFullPath, fileName, initialContent).subscribe({
//           next: (response) => {
//             console.log('File created successfully on backend:', response.message);
//             // After successful backend creation, add to local tree and refresh
//             const newItemId = 'child-file-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
//             const newFullPath = parentFullPath ? `${parentFullPath}/${fileName}` : fileName;
//             const projectRootName = parentNode.isProject ? parentNode.name : parentNode.projectRootName;

//             const newFile: DocumentNode = {
//               id: newItemId,
//               name: fileName,
//               type: 'file',
//               content: initialContent,
//               fullPathInProject: newFullPath,
//               projectRootName: projectRootName,
//             };
//             this._addChildToNode(parentNode.id, newFile);
//             this.showDialogMessage(`File '${fileName}' created successfully.`);
//           },
//           error: (error) => {
//             console.error('Error creating file on backend:', error);
//             const errorMessage = error.error?.message || error.message || 'Unknown error';
//             this.showDialogMessage(`Failed to create file '${fileName}': ${errorMessage}`);
//           }
//         });
//       } else {
//         console.log('New File dialog cancelled or name not provided.');
//       }
//     });
//   }


//   private _addChildToNode(parentId: string, newItem: DocumentNode): void {
//     const parentNode = this.findNodeById(this.allTreeData, parentId);

//     if (parentNode) {
//       if (!parentNode.children) {
//         parentNode.children = [];
//       }
//       parentNode.children.push(newItem);

//       this.dataSource.data = [...this.allTreeData];
//       this.filterTree();
//       setTimeout(() => {
//         const flatParentNode = this.treeControl.dataNodes.find(node => node.id === parentNode.id);
//         if (flatParentNode) {
//           this.treeControl.expand(flatParentNode);
//         }
//       }, 50);
//     } else {
//       console.error(`Parent node with ID ${parentId} not found in tree data. Cannot add child.`);
//     }
//   }

//   private getIconForNode(node: { name: string, type: 'file' | 'folder', isProject?: boolean }): string {
//     if (node.type === 'folder') {
//       return this.getFolderIcon(node.name, node.isProject ? 'project' : undefined);
//     } else if (node.type === 'file') {
//       return this.getFileIcon(node.name);
//     }
//     return 'insert_drive_file';
//   }

//   private getFolderIcon(folderName: string, context?: 'project'): string {
//     if (context === 'project') {
//       return 'folder_special';
//     }

//     switch (folderName.toLowerCase()) {
//       case 'src': return 'code';
//       case 'app': return 'apps';
//       case 'core': return 'settings_ethernet';
//       case 'routes': return 'alt_route';
//       case 'activities': return 'local_activity';
//       case 'auth': return 'lock';
//       case 'bookings': return 'event';
//       case 'home': return 'home';
//       case 'shared': return 'layers';
//       case 'domain': return 'dns';
//       case 'services': return 'cloud_queue';
//       case 'ui': return 'palette';
//       case 'new-activity': return 'add_box';
//       case 'slug': return 'link';
//       case 'admin': return 'admin_panel_settings';
//       case 'login': return 'login';
//       case 'profile': return 'person';
//       case 'register': return 'person_add';
//       case 'new-booking': return 'add_shopping_cart';
//       default: return 'folder';
//     }
//   }

//   private getFileIcon(fileName: string): string {
//     const parts = fileName.split('.');
//     const extension = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';

//     switch (extension) {
//       case 'ts': return 'javascript';
//       case 'js': return 'javascript';
//       case 'html': return 'code';
//       case 'css': return 'style';
//       case 'json': return 'data_object';
//       case 'yaml':
//       case 'yml': return 'receipt_long';
//       case 'md': return 'article';
//       case 'png':
//       case 'jpg':
//       case 'jpeg':
//       case 'gif': return 'image';
//       case 'sh': return 'terminal'; // For shell scripts
//       case 'py': return 'code'; // For Python files
//       case 'tf': return 'cloud_queue'; // Terraform
//       case 'xml': return 'code'; // XML
//       default: return 'description';
//     }
//   }

//   private filterNode(node: DocumentNode, filterText: string, isUnderMatchedAncestor: boolean = false): boolean {
//     const matchesSelf = node.name.toLowerCase().includes(filterText);

//     let childrenToRetain: DocumentNode[] = [];
//     let anyChildOrDescendantMatched = false;

//     const currentIsUnderMatchedAncestor = isUnderMatchedAncestor || matchesSelf;

//     if (node.children && node.children.length > 0) {
//       if (currentIsUnderMatchedAncestor) {
//         for (const child of node.children) {
//           this.filterNode(child, filterText, currentIsUnderMatchedAncestor);
//           childrenToRetain.push(child);
//         }
//         anyChildOrDescendantMatched = true;
//       } else {
//         for (const child of node.children) {
//           if (this.filterNode(child, filterText, false)) {
//             childrenToRetain.push(child);
//             anyChildOrDescendantMatched = true;
//           }
//         }
//       }
//     }

//     node.children = childrenToRetain;
//     return matchesSelf || anyChildOrDescendantMatched || isUnderMatchedAncestor;
//   }

//   filterTree(): void {
//     const filterText = this.searchTerm.toLowerCase().trim();

//     if (!filterText) {
//       this.dataSource.data = JSON.parse(JSON.stringify(this.allTreeData));
//       this.treeControl.collapseAll();
//       this.cdr.detectChanges();
//       return;
//     }

//     const treeDataCopy: DocumentNode[] = JSON.parse(JSON.stringify(this.allTreeData));

//     const filteredData = treeDataCopy.filter((node: DocumentNode) =>
//       this.filterNode(node, filterText, false)
//     );

//     this.dataSource.data = filteredData;

//     this.treeControl.collapseAll();
//     setTimeout(() => {
//       const nodesToExpand: FlatDocumentNode[] = [];

//       this.treeControl.dataNodes.forEach(flatNode => {
//         const isDirectMatch = flatNode.name.toLowerCase().includes(filterText);

//         if (isDirectMatch) {
//           let currentFlatNode: FlatDocumentNode | undefined = flatNode;
//           while (currentFlatNode && currentFlatNode.level > 0) {
//             const parentId = this.getParentIdInHierarchy(this.allTreeData, currentFlatNode.id);
//             const parentNodeInFlatData = this.treeControl.dataNodes.find(n =>
//               n.level === currentFlatNode!.level - 1 && n.id === parentId
//             );
//             if (parentNodeInFlatData) {
//               if (!nodesToExpand.includes(parentNodeInFlatData)) {
//                 nodesToExpand.push(parentNodeInFlatData);
//               }
//               currentFlatNode = parentNodeInFlatData;
//             } else {
//               currentFlatNode = undefined;
//             }
//           }
//         }
//       });

//       nodesToExpand.forEach(node => {
//         this.treeControl.expand(node);
//       });

//       this.cdr.detectChanges();
//     }, 100);

//     this.dataSource.data = filteredData;
//     this.cdr.detectChanges();
//   }

//   private getParentIdInHierarchy(nodes: DocumentNode[], childId: string): string | undefined {
//     for (const node of nodes) {
//       if (node.children) {
//         for (const child of node.children) {
//           if (child.id === childId) {
//             return node.id;
//           }
//           const foundInChild = this.getParentIdInHierarchy(child.children || [], childId);
//           if (foundInChild) {
//             return foundInChild;
//           }
//         }
//       }
//     }
//     return undefined;
//   }

//   onRightClick(event: MouseEvent, node: FlatDocumentNode): void {
//     event.preventDefault();
//     this.contextMenuPosition.x = event.clientX + 'px';
//     this.contextMenuPosition.y = event.clientY + 'px';
//     this.rightClickedNode = node;
//     this.contextMenu.menuData = { 'item': node };
//     this.contextMenu.openMenu();
//   }


//   deleteItem(nodeToDelete: FlatDocumentNode): void {
//     if (!nodeToDelete.fullPathInProject) {
//       this.showDialogMessage('Cannot delete item: Missing full path information.');
//       return;
//     }

//     this.showConfirmationDialog(`Delete "${nodeToDelete.name}"?`)
//       .then(confirmed => {
//         if (confirmed) {
//           // This line is crucial, it calls the backend service
//           this.appService.deleteItem(nodeToDelete.fullPathInProject!).subscribe({
//             next: (response) => {
//               console.log('Item deleted successfully on backend:', response.message);
//               // After successful backend deletion, remove from local tree and refresh
//               const deleted = this._deleteNodeRecursive(this.allTreeData, nodeToDelete.id);

//               if (deleted) {
//                 console.log(`Node "${nodeToDelete.name}" (ID: ${nodeToDelete.id}) deleted from local tree data.`);
//                 this.filterTree(); // Re-filters and updates the tree
//                 this.cdr.detectChanges(); // Ensures UI refresh
//                 this.showDialogMessage(`Item '${nodeToDelete.name}' deleted successfully.`);
//               } else {
//                 console.warn(`Node "${nodeToDelete.name}" (ID: ${nodeToDelete.id}) not found for local deletion after backend success.`);
//                 this.showDialogMessage(`Item '${nodeToDelete.name}' deleted on server, but local tree update failed.`);
//               }
//             },
//             error: (error) => {
//               console.error('Error deleting item on backend:', error);
//               const errorMessage = error.error?.message || error.message || 'Unknown error';
//               this.showDialogMessage(`Failed to delete item '${nodeToDelete.name}': ${errorMessage}`);
//             }
//           });
//         }
//       });
//   }




//   private _deleteNodeRecursive(nodes: DocumentNode[], idToDelete: string): boolean {
//     for (let i = 0; i < nodes.length; i++) {
//       if (nodes[i].id === idToDelete) {
//         nodes.splice(i, 1);
//         return true;
//       }
//       if (nodes[i].children && this._deleteNodeRecursive(nodes[i].children!, idToDelete)) {
//         return true;
//       }
//     }
//     return false;
//   }


//   private showDialogMessage(message: string): void {
//     console.log(`[User Message]: ${message}`);
//   }

//   private showConfirmationDialog(message: string): Promise<boolean> {
//     console.log(`[User Confirmation Request]: ${message}`);
//     return Promise.resolve(true);
//   }
// }











import { Component, ChangeDetectorRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatTreeFlatDataSource, MatTreeFlattener } from '@angular/material/tree';
import { FlatTreeControl } from '@angular/cdk/tree';
import { MatDialog } from '@angular/material/dialog';
import { AddProjectComponent } from './add-project/add-project.component';
import { AddChildItemDialogComponent, NewChildItemData } from './add-child-item-dialog/add-child-item-dialog.component';
import { FileSelectionService, DocumentNode } from '../../shared/file-selection.service';
import { AppService, GitDirectoryNode } from '../../app.service';
import { Subscription } from 'rxjs';

interface FlatDocumentNode extends DocumentNode {
  expandable: boolean;
  level: number;
}

@Component({
  selector: 'app-documents',
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.scss',
})
export class DocumentsComponent implements OnInit, OnDestroy {
  allTreeData: DocumentNode[] = [];
  searchTerm: string = '';

  private _transformer = (node: DocumentNode, level: number): FlatDocumentNode => {
    return {
      expandable: !!node.children && node.children.length > 0,
      name: node.name,
      level: level,
      type: node.type,
      content: node.content,
      id: node.id,
      isProject: node.isProject,
      creationType: node.creationType,
      fullPathInProject: node.fullPathInProject,
      projectRootName: node.projectRootName,
    };
  };

  treeControl = new FlatTreeControl<FlatDocumentNode>(
    node => node.level,
    node => node.expandable,
  );

  treeFlattener = new MatTreeFlattener(
    this._transformer,
    node => node.level,
    node => node.expandable,
    node => node.children,
  );

  dataSource = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);

  @ViewChild('folderContextMenu') contextMenu!: MatMenuTrigger;
  contextMenuPosition = { x: '0px', y: '0px' };
  rightClickedNode!: FlatDocumentNode;

  private projectTreeUpdateSubscription!: Subscription;

  constructor(
    private fileSelectionService: FileSelectionService,
    public dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private appService: AppService
  ) { }

  ngOnInit(): void {
    // We start with an empty workspace. No fetch call here.
    this.allTreeData = [];
    this.updateTreeUI();

    // this.projectTreeUpdateSubscription = this.appService.projectTreeUpdated$.subscribe(() => {
    //   // Only refresh from backend if there are active projects in the workspace
    //   if (this.allTreeData.length > 0) {
    //     console.log('Refreshing active workspace projects...');
    //     // Note: You might want a specialized refresh method here that updates specific roots
    //   }
    // });
  }

  ngOnDestroy(): void {
    if (this.projectTreeUpdateSubscription) {
      this.projectTreeUpdateSubscription.unsubscribe();
    }
  }

  // --- UI ACTIONS ---

  addFileOrFolder(): void {
    const dialogRef = this.dialog.open(AddProjectComponent, {
      width: '800px',
      maxWidth: '95vw',
      disableClose: true,
      panelClass: 'custom-project-dialog'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) return;
      
      switch (result.action) {
        case 'import': this.handleImportExisting(result.data); break;
        case 'clone': this.handleGitClone(result.data); break;
        case 'create_repo': this.handleGitCreate(result.data); break;
      }
    });
  }


  private handleGitCreate(data: any): void {
    this.appService.createNewProject(data).subscribe({
      next: (response) => {
        this.appService.getProjectStructure(data.projectName).subscribe({
          next: (structRes) => {
            const rawStructure = structRes.structure ? structRes.structure : structRes;
            const newNode: DocumentNode = {
              id: 'proj-' + Date.now(),
              name: data.projectName,
              type: 'folder',
              isProject: true,
              fullPathInProject: response.path,
              children: this.mapBackendToFrontend(rawStructure, data.projectName)
            };
            this.allTreeData = [newNode, ...this.allTreeData];
            this.updateTreeUI();
            this.expandNode(data.projectName);
          }
        });
      },
      error: (err) => alert(err.error?.message || 'Creation failed')
    });
  }

  private handleGitClone(cloneData: any): void {
    this.appService.cloneProject(cloneData).subscribe({
      next: (cloneResponse) => {
        this.appService.getProjectStructure(cloneData.projectName).subscribe({
          next: (structResponse) => {
            const rawStructure = structResponse.structure ? structResponse.structure : structResponse;
            const newNode: DocumentNode = {
              id: 'proj-' + Date.now(),
              name: cloneData.projectName,
              type: 'folder',
              isProject: true,
              fullPathInProject: cloneResponse.path,
              children: this.mapBackendToFrontend(rawStructure, cloneData.projectName)
            };
            this.allTreeData = [newNode, ...this.allTreeData];
            this.updateTreeUI();
            this.expandNode(cloneData.projectName);
          }
        });
      },
      error: (err) => alert('Clone failed: ' + (err.error?.message || 'Unknown error'))
    });
  }

  private handleImportExisting(projectMeta: any): void {
    this.appService.getProjectStructure(projectMeta.name).subscribe({
      next: (res: any) => {
        const rawStructure = res.structure ? res.structure : res;
        const rootNode: DocumentNode = {
          id: 'project-' + projectMeta.name,
          name: projectMeta.name,
          type: 'folder',
          isProject: true,
          fullPathInProject: projectMeta.path,
          children: this.mapBackendToFrontend(rawStructure, projectMeta.name)
        };
        this.allTreeData = [rootNode, ...this.allTreeData];
        this.updateTreeUI();
        this.expandNode(projectMeta.name);
      }
    });
  }
  

  private expandNode(name: string): void {
    setTimeout(() => {
      const nodeToExpand = (this as any).treeControl.dataNodes.find(
        (n: any) => n.name === name && n.type === 'folder'
      );
      if (nodeToExpand) {
        (this as any).treeControl.expand(nodeToExpand);
        this.cdr.detectChanges();
      }
    }, 250);
  }

  private handleCreateNew(data: any): void {
    const gitProjectData = {
      title: data.projectName,
      description: data.projectDescription,
      url: data.gitUrl,
      user: data.username,
      token: data.token
    };

    this.appService.createProjectFromGit(gitProjectData).subscribe({
      next: (response: GitDirectoryNode) => {
        if (response.type === 'error') {
          this.showDialogMessage(`Creation Error: ${response.message}`);
          return;
        }

        const mapped = this.mapGitStructureToDocumentNodes([response], null);
        if (mapped.length > 0) {
          const newProject = mapped[0];
          newProject.isProject = true;
          this.allTreeData.unshift(newProject);
          this.updateTreeUI();
          
          setTimeout(() => {
            const node = this.treeControl.dataNodes.find(n => n.id === newProject.id);
            if (node) this.treeControl.expand(node);
          }, 150);
        }
        this.showDialogMessage(`Project '${data.projectName}' cloned successfully!`);
      },
      error: (error) => {
        const msg = error.error?.message || error.message || 'Unknown error';
        this.showDialogMessage(`Failed to create project: ${msg}`);
      }
    });
  }

  private updateTreeUI(): void {
    this.dataSource.data = [...this.allTreeData];
    this.filterTree();
    this.cdr.detectChanges();
  }

  // --- TREE HELPERS (MAP/FILTER/SELECT) ---

  hasChild = (_: number, node: FlatDocumentNode) => {
    return node.type === 'folder' || node.expandable;
  };

  private mapGitStructureToDocumentNodes(gitNodes: GitDirectoryNode[], currentProjectRootName: string | null): DocumentNode[] {
    return gitNodes.map(gitNode => {
      const isNodeAProjectRoot = currentProjectRootName === null;
      const nodeProjectRootName = isNodeAProjectRoot ? gitNode.name : currentProjectRootName;

      return {
        id: 'node-' + (gitNode.path || gitNode.name) + '-' + Math.random().toString(36).substring(2, 9),
        name: gitNode.name,
        type: gitNode.type === 'directory' ? 'folder' : 'file',
        fullPathInProject: gitNode.path,
        projectRootName: nodeProjectRootName,
        isProject: isNodeAProjectRoot,
        children: gitNode.children && gitNode.children.length > 0 ?
          this.mapGitStructureToDocumentNodes(gitNode.children, nodeProjectRootName) :
          (gitNode.type === 'directory' ? [] : undefined),
      };
    });
  }


  private mapBackendToFrontend(nodes: any[], rootName: string): DocumentNode[] {
    if (!nodes || !Array.isArray(nodes)) return [];

    return nodes.map(node => ({
      // Use Base64 of path for unique ID
      id: 'node-' + btoa(node.path).substring(0, 12) + '-' + Math.random().toString(36).substring(2, 5),
      name: node.name,
      type: node.type === 'folder' || node.type === 'directory' ? 'folder' : 'file',
      fullPathInProject: node.path,
      projectRootName: rootName,
      children: node.children && node.children.length > 0 
                ? this.mapBackendToFrontend(node.children, rootName) 
                : (node.type === 'folder' || node.type === 'directory' ? [] : undefined)
    }));
  }

  selectNode(node: FlatDocumentNode): void {
    if (node.type === 'file' && node.fullPathInProject) {
      this.appService.getIacFileContent(node.fullPathInProject).subscribe({
        next: (content: string) => {
          node.content = content;
          this.fileSelectionService.selectFile(node);
          this.cdr.detectChanges();
        },
        error: (err) => {
          node.content = `// Error loading file: ${err.message}`;
          this.fileSelectionService.selectFile(node);
        }
      });
    } else {
      this.fileSelectionService.selectFile(node);
    }
  }

  // --- CRUD OPERATIONS (FILES/FOLDERS) ---

  onNewFolder(parentNode: FlatDocumentNode): void {
    const dialogRef = this.dialog.open(AddChildItemDialogComponent, {
      width: '400px',
      data: { parentName: parentNode.name, itemType: 'folder' }
    });

    dialogRef.afterClosed().subscribe((result: NewChildItemData) => {
      if (result?.name) {
        this.appService.createFolder(parentNode.fullPathInProject || '', result.name).subscribe(() => {
          this.refreshNodeLocally(parentNode.id, result.name, 'folder');
        });
      }
    });
  }

  onNewFile(parentNode: FlatDocumentNode): void {
    const dialogRef = this.dialog.open(AddChildItemDialogComponent, {
      width: '400px',
      data: { parentName: parentNode.name, itemType: 'file' }
    });

    dialogRef.afterClosed().subscribe((result: NewChildItemData) => {
      if (result?.name) {
        this.appService.createFile(parentNode.fullPathInProject || '', result.name, '').subscribe(() => {
          this.refreshNodeLocally(parentNode.id, result.name, 'file');
        });
      }
    });
  }

  private refreshNodeLocally(parentId: string, name: string, type: 'file' | 'folder') {
    const parent = this.findNodeById(this.allTreeData, parentId);
    if (parent) {
      const newNode: DocumentNode = {
        id: 'child-' + Date.now(),
        name: name,
        type: type,
        fullPathInProject: `${parent.fullPathInProject}/${name}`,
        projectRootName: parent.projectRootName,
        children: type === 'folder' ? [] : undefined
      };
      parent.children = parent.children || [];
      parent.children.push(newNode);
      this.updateTreeUI();
    }
  }

  deleteItem(node: FlatDocumentNode): void {
    this.showConfirmationDialog(`Delete ${node.name}?`).then(confirmed => {
      if (confirmed && node.fullPathInProject) {
        this.appService.deleteItem(node.fullPathInProject).subscribe(() => {
          this._deleteNodeRecursive(this.allTreeData, node.id);
          this.updateTreeUI();
        });
      }
    });
  }

  // --- UTILS ---

  filterTree(): void {
    const filterText = this.searchTerm.toLowerCase().trim();
    if (!filterText) {
      this.dataSource.data = [...this.allTreeData];
      return;
    }
    const treeDataCopy = JSON.parse(JSON.stringify(this.allTreeData));
    this.dataSource.data = treeDataCopy.filter((n: any) => this.filterNode(n, filterText));
  }

  private filterNode(node: DocumentNode, text: string): boolean {
    const matches = node.name.toLowerCase().includes(text);
    if (node.children) {
      node.children = node.children.filter(c => this.filterNode(c, text));
      return matches || node.children.length > 0;
    }
    return matches;
  }

  private findNodeById(nodes: DocumentNode[], id: string): DocumentNode | undefined {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = this.findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return undefined;
  }

  private _deleteNodeRecursive(nodes: DocumentNode[], id: string): boolean {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === id) { nodes.splice(i, 1); return true; }
      if (nodes[i].children && this._deleteNodeRecursive(nodes[i].children!, id)) return true;
    }
    return false;
  }

  onRightClick(event: MouseEvent, node: FlatDocumentNode): void {
    event.preventDefault();
    this.contextMenuPosition = { x: event.clientX + 'px', y: event.clientY + 'px' };
    this.rightClickedNode = node;
    this.contextMenu.openMenu();
  }

  private showDialogMessage(message: string): void { console.log(`[UI Message]: ${message}`); }
  private showConfirmationDialog(m: string): Promise<boolean> { return Promise.resolve(window.confirm(m)); }
}