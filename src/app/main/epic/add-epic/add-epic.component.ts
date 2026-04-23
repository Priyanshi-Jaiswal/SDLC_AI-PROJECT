import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppService } from '../../../app.service';

@Component({
  selector: 'app-add-epic',
  templateUrl: './add-epic.component.html',
  styleUrls: ['./add-epic.component.scss']
})
export class AddEpicComponent implements OnInit {
  
  constructor(public dialogRef: MatDialogRef<AddEpicComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private appService: AppService) { }

  userStoryForm!: FormGroup;
  projects: any;
  
  isEditMode: boolean = this.data && this.data.isEdit; 

  ngOnInit(): void {   
    this.getProjectData();
    
    // Initialize the form with original fields
    this.userStoryForm = new FormGroup({
      "project": new FormControl("", Validators.required),
      "userstory": new FormControl("", Validators.required) 
    });

    // Populate form if in edit mode
    if (this.isEditMode && this.data.userStoryData) {
        this.populateFormForEdit(this.data.userStoryData);
    }
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
      
      if (this.isEditMode && this.data.userStoryData) {
        const epicData = this.data.userStoryData;
        
        const selectedProject = this.projects.find((p: any) => p.title === epicData.projectname); 
        
        if (selectedProject) {
            this.userStoryForm.controls['project'].setValue(selectedProject);
        }
      }
    })
  }
  
  populateFormForEdit(epicData: any): void {
      this.userStoryForm.controls['userstory'].setValue(epicData.title);
  }

  onProjectChange(event: any) {
  }

  onSubmit() {
    if(this.userStoryForm.valid) {
      this.dialogRef.close(this.userStoryForm.value);
    }
  }

  onClose() {
    this.dialogRef.close();
  }
}