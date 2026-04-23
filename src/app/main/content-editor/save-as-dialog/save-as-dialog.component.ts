import { Component, Inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DocumentNode } from '../../../shared/file-selection.service'; 
import { MatSelectChange } from '@angular/material/select';

export interface SaveAsDialogData {
  initialFileName: string;
  projectRootName: string;
  fileContent: string;
  projectStructure: DocumentNode[];
}

@Component({
  selector: 'app-save-as-dialog',
  templateUrl: './save-as-dialog.component.html',
  styleUrls: ['./save-as-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SaveAsDialogComponent implements OnInit {
  saveForm: FormGroup;
  projectNames: string[] = [];
  currentProjectFolders: string[] = [];
  private allProjectsMap: Map<string, DocumentNode> = new Map();

  constructor(
    public dialogRef: MatDialogRef<SaveAsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: SaveAsDialogData,
    private fb: FormBuilder,
  ) {
    this.saveForm = this.fb.group({
      selectedProject: ['', Validators.required],
      selectedFolder: ['', Validators.required],
      fileName: [this.data.initialFileName, Validators.required]
    });
  }

  ngOnInit(): void {
    this.data.projectStructure.forEach(projectNode => {
      if (projectNode.type === 'folder' && projectNode.isProject) {
        this.projectNames.push(projectNode.name);
        this.allProjectsMap.set(projectNode.name, projectNode);
      }
    });

    this.projectNames.sort();
    if (this.data.projectRootName && this.projectNames.includes(this.data.projectRootName)) {
      this.saveForm.get('selectedProject')?.setValue(this.data.projectRootName);
      this.onProjectChange({ value: this.data.projectRootName } as MatSelectChange);
    } else if (this.projectNames.length > 0) {
      this.saveForm.get('selectedProject')?.setValue(this.projectNames[0]);
      this.onProjectChange({ value: this.projectNames[0] } as MatSelectChange);
    }
  }

  onProjectChange(event: MatSelectChange): void {
    const selectedProjectName = event.value;
    const projectNode = this.allProjectsMap.get(selectedProjectName);

    this.currentProjectFolders = [];

    if (projectNode) {
      this.extractSubFolderPaths(projectNode.children || [], '');
    }
    this.saveForm.get('selectedFolder')?.setValue('');
  }

  private extractSubFolderPaths(nodes: DocumentNode[], currentRelativePath: string): void {
    for (const node of nodes) {
      if (node.type === 'folder') {
        const newRelativePath = currentRelativePath ? `${currentRelativePath}/${node.name}` : node.name;
        this.currentProjectFolders.push(newRelativePath);

        if (node.children) {
          this.extractSubFolderPaths(node.children, newRelativePath);
        }
      }
    }
    this.currentProjectFolders.sort();
  }

  onSave(): void {
    if (this.saveForm.valid) {
      const selectedProjectName = this.saveForm.get('selectedProject')?.value;
      const selectedFolderRelativePath = this.saveForm.get('selectedFolder')?.value;
      const fileName = this.saveForm.get('fileName')?.value;

      let finalPathForBackend: string;

      if (selectedFolderRelativePath === '') {
        finalPathForBackend = fileName;
      } else {
        finalPathForBackend = `${selectedFolderRelativePath}/${fileName}`;
      }

      finalPathForBackend = finalPathForBackend.replace(/^\/|\/$/g, '');

      console.log('SaveAsDialog: Sending to backend:');
      console.log('  project (backend "project" param):', selectedProjectName);
      console.log('  path (backend "path" param):', finalPathForBackend);
      console.log('  content (backend "content" param):', this.data.fileContent.substring(0, Math.min(this.data.fileContent.length, 100)) + '...');

      this.dialogRef.close({
        fullPathInProject: finalPathForBackend,
        fileName: fileName,
        projectRootName: selectedProjectName,
        fileContent: this.data.fileContent
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}