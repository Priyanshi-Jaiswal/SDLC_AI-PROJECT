import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import { AppService } from '../../app.service';
import { MatDateRangePicker } from '@angular/material/datepicker';
import { MatDateRangeInput } from '@angular/material/datepicker';

@Component({
  selector: 'app-report',
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportComponent implements OnInit {
  projectData: any;
  selectedRow: any;
  isDisable = true;
  selectedProject: any;
  projects: any;
  startDate: any;
  endDate: any;
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];
  selectedStatus: any;
  reportData: any[] = [];
  status = ["ALL", "Not Executed", "Passed", "Failed"];
  colDefs: ColDef[] = [    
    { field: "projectname", headerName: "Project", filter: 'agTextColumnFilter', flex: 1 },
    { field: "jirauserstoryId", headerName: "JIRA Userstory ID", filter: 'agTextColumnFilter', flex: 1 },
    { field: "tc_jira_key", headerName: "Testcase", filter: 'agTextColumnFilter', flex: 1 },
    { field: "tc_title", headerName: "Test case", filter: 'agTextColumnFilter', flex: 4 },
    { field: "testScriptStatus", headerName: "Status", filter: 'agTextColumnFilter', flex: 1 }
  ];

  constructor(private appService: AppService, private cdr: ChangeDetectorRef) { }

  ngOnInit() {
    this.getProjectData();
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    this.selectedRow = event.node.data;
  }

  onProjectChange(event: any) {
    this.selectedProject = event.value;
  }

  onStatusChange(event: any) {
    this.selectedStatus = event.value;
  }

  generate() {
    const localStartDate = new Date(this.startDate);
    const localEndDate = new Date(this.endDate);
    const obj = {
      "project": this.selectedProject,
      "status": this.selectedStatus,
      "startDate": localStartDate.toISOString(),
      "endDate": localEndDate.toISOString()
    };
    this.appService.report(obj).subscribe((result: any) => {
      const reportData = result['response'];
      this.reportData = reportData;
      this.cdr.detectChanges();
    });
  }
}
