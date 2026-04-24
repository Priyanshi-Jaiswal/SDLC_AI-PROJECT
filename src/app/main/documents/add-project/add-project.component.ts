import { Component, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AppService } from '../../../app.service';

@Component({
  selector: 'app-add-project',
  templateUrl: './add-project.component.html',
  styleUrls: ['./add-project.component.scss']
})
export class AddProjectComponent implements OnInit {
  projectForm!: FormGroup;
  existingProjects: any[] = [];
  selectedExistingProject: any = null;
  selectedTabIndex = 0;

  constructor(
    public dialogRef: MatDialogRef<AddProjectComponent>,
    private fb: FormBuilder,
    private appService: AppService
  ) {}

  ngOnInit(): void {
    this.projectForm = this.fb.group({
      projectName: ['', Validators.required],
      projectDescription: [''],
      gitUrl: [''], 
      token: ['', Validators.required],
      isPrivate: [true],
      initReadme: [true],
      username: [''] 
    });
    this.loadLibrary();
  }

  loadLibrary() {
    this.appService.getAllUserProjects().subscribe({
      next: (projects: any[]) => this.existingProjects = projects,
      error: () => this.existingProjects = []
    });
  }

  onTabChange(index: number) {
    this.selectedTabIndex = index;
    const gitUrlControl = this.projectForm.get('gitUrl');
    // Git URL is only mandatory for Cloning
    if (index === 1) { 
      gitUrlControl?.setValidators([Validators.required]);
    } else {
      gitUrlControl?.clearValidators();
    }
    gitUrlControl?.updateValueAndValidity();
  }

  onClose(): void {
    this.dialogRef.close();
  }

  onImport(): void {
    if (this.selectedExistingProject) {
      this.dialogRef.close({ action: 'import', data: this.selectedExistingProject });
    }
  }

  onSubmitGit(): void {
    if (this.projectForm.valid) {
      const action = this.selectedTabIndex === 1 ? 'clone' : 'create_repo';
      this.dialogRef.close({ action: action, data: this.projectForm.value });
    }
  }
}