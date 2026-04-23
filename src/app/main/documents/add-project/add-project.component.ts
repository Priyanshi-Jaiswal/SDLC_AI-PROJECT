// import { Component, Inject, OnInit } from '@angular/core';
// import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
// import { FormBuilder, FormGroup, Validators } from '@angular/forms';

// export interface ProjectData {
//   projectName: string;
//   projectDescription: string;
//   gitUrl: string;
//   username: string;
//   token: string;
// }

// // export interface AddFileOrFolderDialogData {
// //     parentProjectName: string;
// //   }

// @Component({
//   selector: 'app-add-project',
//   templateUrl: './add-project.component.html',
//   styleUrl: './add-project.component.scss'
// })

// export class AddProjectComponent implements OnInit {
//   projectForm!: FormGroup;

//   constructor(
//     // public dialogRef: MatDialogRef<AddProjectComponent>,
//     // private fb: FormBuilder
    
//           public dialogRef: MatDialogRef<AddProjectComponent>,
//           private fb: FormBuilder,
//           @Inject(MAT_DIALOG_DATA) public data: ProjectData
      
//   ) {}

//   ngOnInit(): void {
//     this.projectForm = this.fb.group({
//       projectName: ['', Validators.required],
//       projectDescription: [''],
//       gitUrl: [''],
//       username: [''],
//       token: ['']
//     });

//     console.log('AddProjectComponent: Form initialized in ngOnInit.');
//     // Check if form is valid right after init (it should be false due to Validators.required)
//     console.log('AddProjectComponent: Form validity after ngOnInit:', this.projectForm.valid);
//   }

//   onClose(): void {
//     this.dialogRef.close(); // Closes the dialog without passing any data
//   }

//   onSubmit(): void {
//     if (this.projectForm.valid) {
//       const dataToReturn = this.projectForm.value as ProjectData;
//       console.log('AddProjectComponent: Data being returned:', dataToReturn); // <-- ADD THIS LINE
//       this.dialogRef.close(dataToReturn);
//     }
//   }
// }








/*
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AppService } from '../../../app.service';

// Fix TS2305: Ensure this is EXPORTED
export interface ProjectData {
  projectName: string;
  projectDescription: string;
  gitUrl: string;
  username: string;
  token: string;
}

@Component({
  selector: 'app-add-project',
  templateUrl: './add-project.component.html',
  styleUrls: ['./add-project.component.scss']
})
export class AddProjectComponent implements OnInit {
  projectForm!: FormGroup;
  existingProjects: any[] = [];
  selectedExistingProject: any = null;

  selectedTabIndex: number = 0;

  constructor(
    public dialogRef: MatDialogRef<AddProjectComponent>,
    private fb: FormBuilder,
    private appService: AppService
  ) {}

  ngOnInit(): void {
    this.projectForm = this.fb.group({
      projectName: ['', Validators.required],
      projectDescription: [''],
      gitUrl: ['', Validators.required],
      username: [''],
      token: ['']
    });

    // Fix TS7006: Add explicit types (projects: any[]) and (err: any)
    this.appService.getAllUserProjects().subscribe({
      next: (projects: any[]) => {
        this.existingProjects = projects;
      },
      error: (err: any) => {
        console.error('Could not load existing projects', err);
        this.existingProjects = [];
      }
    });
  }

  onTabChange(index: number) {
    this.selectedTabIndex = index;
    console.log('Tab changed to:', index);
  }

  onClose(): void {
    this.dialogRef.close();
  }

  onImport(): void {
    if (this.selectedExistingProject) {
      this.dialogRef.close({ action: 'import', data: this.selectedExistingProject });
    }
  }

  onCreate(): void {
    if (this.projectForm.valid) {
      this.dialogRef.close({ action: 'create', data: this.projectForm.value });
    }
  }
}
  */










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