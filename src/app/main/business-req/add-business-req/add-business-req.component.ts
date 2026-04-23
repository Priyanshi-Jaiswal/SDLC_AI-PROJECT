import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppService } from '../../../app.service';

@Component({
  selector: 'app-add-business-req',
  templateUrl: './add-business-req.component.html',
  styleUrl: './add-business-req.component.scss'
})
export class AddBusinessReqComponent {

  constructor(public dialogRef: MatDialogRef<AddBusinessReqComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private appService: AppService) { }

  requirementForm!: FormGroup;
  projects: any;
  isEditMode: boolean = this.data && this.data.isEdit;
  selectedFileName: string | null = null;

  existingFileName: string | null = null;

  ngOnInit(): void {
    // this.getProjectData();

    this.requirementForm = new FormGroup({
      "project": new FormControl("", Validators.required),
      "reqId": new FormControl({ value: "", disabled: this.isEditMode }, Validators.required),
      "title": new FormControl("", Validators.required),
      "businessReq": new FormControl("", Validators.required),
      "businessObj": new FormControl("", Validators.required),
      "sourceType": new FormControl("url"), 
      "sourceUrl": new FormControl(""), 
      "sourceFile": new FormControl(null)
    });

    this.setupDynamicValidators();

    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];

    if (this.isEditMode && this.data.requirementData) {
      this.populateFormForEdit(this.data.requirementData);
    }
  });
  }

  setupDynamicValidators(): void {
    const sourceTypeControl = this.requirementForm.get('sourceType');
    const sourceUrlControl = this.requirementForm.get('sourceUrl');
    const sourceFileControl = this.requirementForm.get('sourceFile');

    if (!sourceTypeControl || !sourceUrlControl || !sourceFileControl) {
      return;
    }

    sourceTypeControl.valueChanges.subscribe(type => {
      if (type === 'url') {
        sourceFileControl.setValue(null);
        this.selectedFileName = null; 
      } 
      else if (type === 'file') {
        sourceUrlControl.setValue('');
      }
      
      sourceUrlControl.clearValidators();
      sourceFileControl.clearValidators();
      
      sourceUrlControl.updateValueAndValidity();
      sourceFileControl.updateValueAndValidity();
    });
}

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];

    if (file) {
      if (file.name.endsWith('.yaml') || file.name.endsWith('.yml')) {
        this.selectedFileName = file.name;
        this.requirementForm.patchValue({ sourceFile: file });
        this.requirementForm.get('sourceFile')?.markAsTouched();
        // this.requirementForm.get('sourceFile')?.updateValueAndValidity();
      } else {
        alert("Please select a valid .yaml or .yml file.");
        this.selectedFileName = null;
        this.requirementForm.patchValue({ sourceFile: null });
        event.target.value = null; 
        // this.requirementForm.get('sourceFile')?.updateValueAndValidity();
      }
    }
  }

  populateFormForEdit(requirementData: any): void {
    const selectedProject = this.projects.find((p: any) => p.title === requirementData.project_name);

    let sourceType = 'url';
    let sourceUrl = requirementData.yaml_url;
    const filePath = requirementData.local_yaml_path;

    if (filePath && !sourceUrl) {
      sourceType = 'file';
      try {
        this.existingFileName = filePath.split(/[\\/]/).pop();
      } catch (e) {
        this.existingFileName = "Existing file";
      }
    }

    this.requirementForm.patchValue({
      project: selectedProject ? selectedProject : null,
      reqId: requirementData._id, 
      title: requirementData.title,
      businessReq: requirementData.business_requirement,
      businessObj: requirementData.business_objective,
      sourceType: sourceType, 
      sourceUrl: sourceUrl
    });
    // this.requirementForm.get('sourceUrl')?.updateValueAndValidity();
    // this.requirementForm.get('sourceFile')?.updateValueAndValidity();
  }


  onSubmit() {
    if (this.requirementForm.valid) {
      this.dialogRef.close(this.requirementForm.getRawValue());
    } else {
      this.requirementForm.markAllAsTouched(); 
    }
  }

  onClose() {
    this.dialogRef.close();
  }

}
