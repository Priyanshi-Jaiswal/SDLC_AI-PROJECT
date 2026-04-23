import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { AddRowComponent } from './add-row/add-row.component';
import { AppService } from '../../app.service';
import { MatPaginator } from '@angular/material/paginator';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';

@Component({
  selector: 'app-jira',
  templateUrl: './jira.component.html',
  styleUrls: ['./jira.component.scss']
})

export class JiraComponent implements OnInit {
  selectedTestCases: any = [];
  tableViewData: any;
  showForm = false;
  firstname = '';
  rowVal: any;
  searchJira: any;
  selectedRow: any;
  
  colDefs: ColDef[] = [
    { field: "select", headerName: "Select", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    { field: "SETTINGS_TYPE", headerName: "Settings Type", filter: 'agTextColumnFilter', flex: 2 },
    { field: "JIRAURL", headerName: "Jira URL", filter: 'agTextColumnFilter', flex: 2 },
    { field: "PROJECTID", headerName: "Project ID", filter: 'agTextColumnFilter', flex: 2 },
    { field: "ASSIGNEDUSER", headerName: "Assigned User", filter: 'agTextColumnFilter', flex: 2 },
    { field: "LOGINUSER", headerName: "Login User", filter: 'agTextColumnFilter', flex: 2 },
    { field: "PASSWORD", headerName: "Password", filter: 'agTextColumnFilter', flex: 2, valueGetter: () => '*********' },
    { field: "APITOKEN", headerName: "Api Token", filter: 'agTextColumnFilter', flex: 2, valueGetter: () => '*********' },
    { field: "JIRAURL", headerName: "JIRA URL", filter: 'agTextColumnFilter', flex: 2 },
  ];
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  constructor(private dialog: MatDialog, private appService: AppService) { }
  @ViewChild(MatPaginator, { static: false }) paginator!: MatPaginator;

  ngOnInit() {
    this.getFormData();
  }

  getFormData() {
    this.appService.getFormData().subscribe(result => {
      this.tableViewData = result;
    })
  }

  onRowSelected(event: RowSelectedEvent) {
    this.selectedRow = event.node.data;
  }

  onAdd() {
    const dialogRef = this.dialog.open(AddRowComponent, {     
      data: false
    })
    dialogRef.afterClosed().subscribe(res => {
      const obj = {
        _id: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
        SETTINGS_TYPE: "JIRA",
        JIRAURL: res.jira_url,
        PROJECTID: res.project_id,
        ASSIGNEDUSER: res.assigned_user,
        LOGINUSER: res.login_user,
        PASSWORD: res.password,
        APITOKEN: res.api_token,
      }
      this.appService.addFormData(obj).subscribe(result => {
        this.getFormData();
      })
    })
  }

  onEdit() {
    if (this.selectedRow) {
      const dialogRef = this.dialog.open(AddRowComponent, {
        data: this.selectedRow
      })
      dialogRef.afterClosed().subscribe(res => {
        const obj = {
          _id: this.selectedRow._id,
          SETTING_TYPE: "JIRA",
          JIRAURL: res.jira_url,
          PROJECTID: res.project_id,
          ASSIGNEDUSER: res.assigned_user,
          LOGINUSER: res.login_user,
          PASSWORD: res.password,
          APITOKEN: res.api_token,
        }
        this.appService.EditFormData(obj).subscribe(result => {
          this.getFormData();
        })
      })
    } else {
      alert("Please select row to edit")
    }
  }

  onDelete() {
    if (this.selectedRow) {
      this.appService.deleteFormData(this.selectedRow._id).subscribe(result => {
        this.getFormData();
      })
    } else {
      alert("Please select row to delete")
    }
  }
}
