import { Component, OnDestroy, OnInit } from '@angular/core';
import { FileSelectionService, DocumentNode } from '../../shared/file-selection.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CodeModel, CodeEditorService } from '@ngstack/code-editor';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SaveAsDialogComponent, SaveAsDialogData } from '../content-editor/save-as-dialog/save-as-dialog.component';
import { AppService } from '../../app.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-content-editor',
  templateUrl: './content-editor.component.html',
  styleUrl: './content-editor.component.scss'
})
export class ContentEditorComponent implements OnInit, OnDestroy {
  openFiles: DocumentNode[] = [];
  selectedTabIndex: number = 0;

  // Monaco Editor properties
  codeModel: CodeModel = {
    language: 'plaintext',
    uri: 'main.txt',
    value: ''
  };
  editorOptions: any = {
    contextmenu: true,
    lineNumbers: 'on' as const,
    automaticLayout: true,
    readOnly: true
  };
  // editorTheme: string = 'vs-dark';

  originalActiveFileContent: string = '';
  hasChanges: boolean = false;
  projectsData: DocumentNode[] = [];

  constructor(
    private fileSelectionService: FileSelectionService,
    private codeEditorService: CodeEditorService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private appService: AppService
  ) {
    console.log('ContentEditorComponent: Constructor - Subscribing to file selection services.');

    this.fileSelectionService.selectedFile$
      .pipe(takeUntilDestroyed())
      .subscribe(file => {
        console.log('ContentEditorComponent: selectedFile$ emitted:', file);
        if (file) {
          this.openFileInTab(file);
        } else {
          console.log('ContentEditorComponent: selectedFile$ emitted null, clearing content.');
          this.openFiles = [];
          this.selectedTabIndex = 0;
          this.updateActiveTabContent();
        }
      });

    this.fileSelectionService.generatedCodeToOpen$
      .pipe(takeUntilDestroyed())
      .subscribe(generatedDoc => {
        console.log('ContentEditorComponent: generatedCodeToOpen$ emitted:', generatedDoc);
        if (generatedDoc) {
          this.openFileInTab(generatedDoc);
        }
      });
  }

  ngOnInit(): void {
    this.appService.getGitProjectData().subscribe({
      next: (result: { response: DocumentNode[] }) => {
        this.projectsData = result["response"];
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching project data for Save As dialog:', err);
        this.snackBar.open('Failed to load project structure for saving.', 'Dismiss', { duration: 3000 });
      }
    });
  }

  ngOnDestroy(): void {
    console.log('ContentEditorComponent: ngOnDestroy');
  }

  private openFileInTab(file: DocumentNode): void {
    console.log('ContentEditorComponent: openFileInTab called for file:', file);

    const existingTabIndex = this.openFiles.findIndex(f => f.id === file.id);
    console.log('ContentEditorComponent: Existing tab index for file.id', file.id, 'is:', existingTabIndex);

    if (existingTabIndex !== -1) {
      console.log('ContentEditorComponent: File already open, switching to tab', existingTabIndex);
      this.selectedTabIndex = existingTabIndex;
    } else {
      console.log('ContentEditorComponent: File not open, adding new tab.');
      const fileContent = file.content === undefined || file.content === null ? '' : file.content;
      const newFile: DocumentNode = {
        ...file,
        content: fileContent,
        id: file.id || (file.fullPathInProject || file.name)
      };
      this.openFiles.push(newFile);
      this.selectedTabIndex = this.openFiles.length - 1;
      console.log('ContentEditorComponent: openFiles after push:', this.openFiles);
    }
    this.updateActiveTabContent();
  }

  onTabChange(event: any): void {
    console.log('ContentEditorComponent: Tab changed to index:', event.index);
    this.selectedTabIndex = event.index;
    this.updateActiveTabContent();
  }

  private updateActiveTabContent(): void {
    console.log('ContentEditorComponent: updateActiveTabContent called.');
    if (this.openFiles.length > 0) {
      const activeFile = this.openFiles[this.selectedTabIndex];
      console.log('ContentEditorComponent: Active file:', activeFile);

      this.codeModel = {
        language: activeFile.language || this.getLanguageFromFileName(activeFile.name),
        uri: activeFile.name,
        value: activeFile.content || ''
      };

      this.originalActiveFileContent = activeFile.content ?? '';
      this.hasChanges = activeFile.isGenerated || (this.codeModel.value !== this.originalActiveFileContent);

      this.editorOptions = {
        ...this.editorOptions,
        readOnly: activeFile.isGenerated || !activeFile.fullPathInProject
      };
      console.log('ContentEditorComponent: Editor readOnly set to:', this.editorOptions.readOnly);
      console.log('ContentEditorComponent: currentFileContent (Monaco) set to:', this.codeModel.value);
    } else {
      console.log('ContentEditorComponent: No open files, clearing content and setting editor read-only.');
      this.codeModel = {
        language: 'plaintext',
        uri: 'main.txt',
        value: ''
      };
      this.originalActiveFileContent = '';
      this.hasChanges = false;
      this.editorOptions = { ...this.editorOptions, readOnly: true };
    }
  }

  onCodeEditorValueChange(value: string): void {
    if (this.openFiles.length > 0 && !this.editorOptions.readOnly) {
      this.openFiles[this.selectedTabIndex].content = value;
      this.hasChanges = value !== this.originalActiveFileContent;
    } else if (this.editorOptions.readOnly) {
      console.warn('Attempted to change content of a read-only editor. Changes will not be saved for generated code.');
    }
  }

  onEditorInitialized(editor: any): void {
  }

  saveAndCommit(): void {
    console.log('ContentEditorComponent: Save & Commit clicked.');
    if (this.openFiles.length > 0) {
      const activeFile = this.openFiles[this.selectedTabIndex];

      if (activeFile.isGenerated) {
        this.openSaveAsDialog(activeFile);
        return;
      }

      if (this.hasChanges) {
        console.log(`Saving and committing changes to ${activeFile.name}:`);
        console.log('New Content:', activeFile.content);

        activeFile.content = activeFile.content ?? '';
        this.appService.saveFile(activeFile.projectRootName || '', 
          activeFile.fullPathInProject!,   
          activeFile.content || '').subscribe({
          next: (res: any) => {
            this.originalActiveFileContent = activeFile.content ?? '';
            this.hasChanges = false;
            this.snackBar.open(`Changes to "${activeFile.name}" saved and committed!`, 'Dismiss', { duration: 2000 });
            console.log('File saved successfully:', res);
          },
          error: (err: HttpErrorResponse) => {
            console.error('Error saving file:', err);
            this.snackBar.open(`Failed to save changes to "${activeFile.name}".`, 'Dismiss', { duration: 3000 });
          }
        });
      } else {
        this.snackBar.open('No changes to save.', 'Dismiss', { duration: 2000 });
      }
    } else {
      this.snackBar.open('No file selected to save.', 'Dismiss', { duration: 2000 });
    }
  }

  private openSaveAsDialog(file: DocumentNode): void {
    if (!this.projectsData || this.projectsData.length === 0) {
      this.snackBar.open('Project structure not loaded. Cannot save file.', 'Dismiss', { duration: 3000 });
      return;
    }

    const config = new MatDialogConfig();
    config.width = '1000px';
    config.data = {
      initialFileName: file.name,
      projectRootName: file.projectRootName || (this.projectsData[0] ? this.projectsData[0].name : 'default-project'),
      fileContent: file.content,
      projectStructure: this.projectsData
    } as SaveAsDialogData;

    const dialogRef = this.dialog.open(SaveAsDialogComponent, config);

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('Dialog result:', result);
        this.appService.saveGeneratedFile(
          result.projectRootName,
          result.fullPathInProject,
          result.fileContent
        ).subscribe({
          next: (response: any) => {
            this.snackBar.open(`File saved as "${result.fullPathInProject}" successfully!`, 'Dismiss', { duration: 3000 });
            this.removeGeneratedFileTab(file.id);
            this.appService.notifyProjectTreeUpdated();

          },
          error: (err: HttpErrorResponse) => {
            console.error('Error saving generated file:', err);
            this.snackBar.open(`Failed to save file: ${err.error?.message || err.message}`, 'Dismiss', { duration: 5000 });
          }
        });
      } else {
        console.log('Save As dialog cancelled.');
      }
      this.hasChanges = false;
    });
  }

  private removeGeneratedFileTab(fileId: string): void {
    const indexToRemove = this.openFiles.findIndex(f => f.id === fileId && f.isGenerated);
    if (indexToRemove !== -1) {
      this.closeTab(indexToRemove, new MouseEvent('click'));
    }
  }


  closeTab(index: number, event: MouseEvent): void {
    console.log('ContentEditorComponent: closeTab called for index:', index);
    event.stopPropagation();

    const wasActive = (index === this.selectedTabIndex);

    this.openFiles.splice(index, 1);
    console.log('ContentEditorComponent: openFiles after splice:', this.openFiles);

    if (this.openFiles.length === 0) {
      console.log('ContentEditorComponent: No tabs left.');
      this.fileSelectionService.clearSelection();
      this.selectedTabIndex = 0;
      this.updateActiveTabContent();
    } else if (wasActive) {
      console.log('ContentEditorComponent: Closed active tab, adjusting selectedTabIndex.');
      this.selectedTabIndex = Math.min(this.selectedTabIndex, this.openFiles.length - 1);
      this.updateActiveTabContent();
    } else if (index < this.selectedTabIndex) {
      console.log('ContentEditorComponent: Closed tab before active, decrementing selectedTabIndex.');
      this.selectedTabIndex--;
    }
  }

  private getLanguageFromFileName(fileName: string): string {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'js':
      case 'mjs':
      case 'cjs':
        return 'javascript';
      case 'ts':
        return 'typescript';
      case 'html':
      case 'htm':
        return 'html';
      case 'css':
        return 'css';
      case 'json':
        return 'json';
      case 'xml':
        return 'xml';
      case 'py':
        return 'python';
      case 'java':
        return 'java';
      case 'c':
        return 'c';
      case 'cpp':
        return 'cpp';
      case 'cs':
        return 'csharp';
      case 'go':
        return 'go';
      case 'php':
        return 'php';
      case 'rb':
        return 'ruby';
      case 'md':
        return 'markdown';
      case 'scss':
        return 'scss';
      case 'less':
        return 'less';
      case 'yaml':
      case 'yml':
        return 'yaml';
      case 'sql':
        return 'sql';
      case 'sh':
        return 'shell';
      case 'jsonc':
        return 'jsonc';
      default:
        return 'plaintext';
    }
  }
}