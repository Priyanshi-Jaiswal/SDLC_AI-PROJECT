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