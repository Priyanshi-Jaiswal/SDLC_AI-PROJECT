import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject, Observable } from 'rxjs';

export interface DocumentNode {
  id: string;
  name: string;
  type: 'folder' | 'file' | 'generated-code';
  content?: string;
  path?: string; 
  children?: DocumentNode[]; 
  isProject?: boolean; 
  isGenerated?: boolean;
  language?: string;
  projectRootName?: string;
  fullPathInProject?: string;
  creationType?: 'local-folder' | 'git-clone'; 
  gitUrl?: string; 
  gitUsername?: string; 
  gitToken?: string; 
  gitDescription?: string; 
  iconName?: string;
}

@Injectable({
  providedIn: 'root'
})

export class FileSelectionService {
  private _selectedFile = new BehaviorSubject<DocumentNode | null>(null);
  selectedFile$ = this._selectedFile.asObservable();

  private _generatedCodeToOpen = new BehaviorSubject<DocumentNode | null>(null);
  generatedCodeToOpen$ = this._generatedCodeToOpen.asObservable();

  private _refreshProjectTree = new Subject<void>();
  refreshProjectTree$ = this._refreshProjectTree.asObservable();

  // NEW: BehaviorSubject to hold the current project structure
  private _currentProjectStructure = new BehaviorSubject<DocumentNode[]>([]);
  currentProjectStructure$ = this._currentProjectStructure.asObservable();


  constructor() { }

  selectFile(file: DocumentNode | null): void {
    console.log('FileSelectionService: Selecting file:', file);
    this._selectedFile.next(file);
  }

  clearSelection(): void {
    console.log('FileSelectionService: Clearing selection.');
    this._selectedFile.next(null);
    this._generatedCodeToOpen.next(null);
  }

  openGeneratedCodeInEditor(
    fileName: string,
    content: string,
    language: string,
    suggestedFullPath?: string,
    isGenerated: boolean = false // Add this parameter with a default value
  ): void {
    const generatedDoc: DocumentNode = {
      id: `generated-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, // Unique ID for generated content
      name: fileName,
      type: 'file',
      content: content,
      language: language,
      fullPathInProject: suggestedFullPath, 
      isGenerated: isGenerated
    };
    this._generatedCodeToOpen.next(generatedDoc);
  }

  triggerProjectTreeRefresh(): void {
    console.log('FileSelectionService: Triggering project tree refresh.');
    this._refreshProjectTree.next();
  }

  updateProjectStructure(structure: DocumentNode[]): void {
    console.log('FileSelectionService: Updating project structure.');
    this._currentProjectStructure.next(structure);
  }

}