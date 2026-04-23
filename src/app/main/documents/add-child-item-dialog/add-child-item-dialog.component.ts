import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select'; // Import MatSelectModule

export interface AddChildItemDialogData {
  parentName: string;
  itemType: 'folder' | 'file';
}

export interface NewChildItemData {
  name: string;
}

@Component({
  selector: 'app-add-child-item-dialog',
  templateUrl: './add-child-item-dialog.component.html',
  styleUrls: ['./add-child-item-dialog.component.scss'],
})
export class AddChildItemDialogComponent implements OnInit {
  addItemForm!: FormGroup;
  dialogTitle: string = '';

  availableExtensions: string[] = [
    'txt', 'sh', 'xml', 'yaml', 'log', 'json', 'cfg', 'md'
  ];

  constructor(
    public dialogRef: MatDialogRef<AddChildItemDialogComponent>,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: AddChildItemDialogData
  ) { }

  ngOnInit(): void {
    console.log('AddChildItemDialogComponent received data:', this.data);

    this.dialogTitle = `New ${this.data.itemType === 'folder' ? 'Folder' : 'File'} in "${this.data.parentName}"`;

    if (this.data.itemType === 'folder') {
      this.addItemForm = this.fb.group({
        itemName: ['', Validators.required]
      });
    } else { // itemType === 'file'
      this.addItemForm = this.fb.group({
        fileName: ['', Validators.required],
        fileExtension: ['txt', Validators.required]
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onAdd(): void {
    if (this.addItemForm.valid) {
      let resultName: string;
      if (this.data.itemType === 'folder') {
        resultName = this.addItemForm.get('itemName')?.value;
      } else { // itemType === 'file'
        const fileName = this.addItemForm.get('fileName')?.value;
        const fileExtension = this.addItemForm.get('fileExtension')?.value;
        resultName = `${fileName}.${fileExtension}`;
      }
      this.dialogRef.close({ name: resultName } as NewChildItemData);
    }
  }
}