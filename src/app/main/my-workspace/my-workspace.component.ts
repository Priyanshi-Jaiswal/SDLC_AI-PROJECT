import { Component, OnInit, ViewChild } from '@angular/core';
import { AppService } from '../../app.service';

@Component({
  selector: 'app-my-workspace',
  templateUrl: './my-workspace.component.html',
  styleUrls: ['./my-workspace.component.scss']
})
export class MyWorkspaceComponent implements OnInit {
  projectsCount: any;
  userStoriesCount: any;
  testCasesCount: any;
  bugChartOptions: any = {
    exportEnabled: true,
    title: {
      text: "Execution status for each project"
    },
    axisX: {
      title: "Project Name"
    },
    axisY: {
      title: "Testcase execution status"
    },
    toolTip: {
      shared: true
    },
    legend: {
      horizontalAlign: "right",
      verticalAlign: "center",
      reversed: true
    },
    data: [{
      type: "stackedColumn100",
      name: "Pass",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#00ca4d",
      dataPoints: []
    }, {
      type: "stackedColumn100",
      name: "Fail",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#ee0000",
      dataPoints: []
    },
    {
      type: "stackedColumn100",
      name: "Not Executed",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#389cff",
      dataPoints: []
    }]
  }

  pieChartOptions: any = {
    animationEnabled: true,
    title: {
      text: "Testcase Execution Status"
    },
    data: [{
      type: "doughnut",
      yValueFormatString: "#,###.##",
      indexLabel: "{name}",
      dataPoints: []
    }]
  }

  stackBarChartOptions: any = {
    exportEnabled: true,
    title: {
      text: "Execution status for each project"
    },
    axisX: {
      title: "Project Name"
    },
    axisY: {
      title: "Testcase execution status"
    },
    toolTip: {
      shared: true
    },
    legend: {
      horizontalAlign: "right",
      verticalAlign: "center",
      reversed: true
    },
    data: [{
      type: "stackedColumn100",
      name: "Pass",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#00ca4d",
      dataPoints: []
    }, {
      type: "stackedColumn100",
      name: "Fail",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#ee0000",
      dataPoints: []
    },
    {
      type: "stackedColumn100",
      name: "Not Executed",
      showInLegend: "true",
      indexLabel: "#percent %",
      indexLabelPlacement: "inside",
      indexLabelFontColor: "white",
      color: "#389cff",
      dataPoints: []
    }]
  }

  constructor(private appService: AppService) { }

  ngOnInit() {
    this.getCount();
    this.getBugStatus();
    this.getExecutionStatus();
    this.getAllExecutinStatus();
  }

  getCount() {
    this.appService.getCount().subscribe((result: any) => {
      this.projectsCount = result['project'];
      this.userStoriesCount = result['userstory'];
      this.testCasesCount = result['testcases'];
    });
  }

  getExecutionStatus() {
    this.appService.getExecutionStatus().subscribe((res: any) => {
      this.stackBarChartOptions = {
        exportEnabled: true,
        title: {
          text: "Execution status for each project"
        },
        axisX: {
          title: "Project Name"
        },
        axisY: {
          title: "Testcase execution status"
        },
        toolTip: {
          shared: true
        },
        legend: {
          horizontalAlign: "right",
          verticalAlign: "center",
          reversed: true
        },
        data: [{
          type: "stackedColumn100",
          name: "Pass",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#00ca4d",
          dataPoints: []
        }, {
          type: "stackedColumn100",
          name: "Fail",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#ee0000",
          dataPoints: []
        },
        {
          type: "stackedColumn100",
          name: "Not Executed",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#389cff",
          dataPoints: []
        }]
      }
      const projectExecutionStatus = res;
      projectExecutionStatus.forEach((element: any) => {
        this.stackBarChartOptions.data[0].dataPoints.push({ y: element["pass"], label: element["name"] });
        this.stackBarChartOptions.data[1].dataPoints.push({ y: element["fail"], label: element["name"] });
        this.stackBarChartOptions.data[2].dataPoints.push({ y: element["not_executed"], label: element["name"] });
      });
    })
  }

  getAllExecutinStatus() {
    this.appService.getAllExecutionStatus().subscribe((res: any) => {
      this.pieChartOptions = {
        animationEnabled: true,
        title: {
          text: "Testcase Execution Status"
        },
        data: [{
          type: "doughnut",
          yValueFormatString: "#,###.##",
          indexLabel: "{name}",
          dataPoints: []
        }]
      }
      const allExecutionStatus = res;
      const statuses = [
        { y: allExecutionStatus["fail"], name: "Fail", color: "#e30000" },
        { y: allExecutionStatus["pass"], name: "Pass", color: "#00ca4d" },
        { y: allExecutionStatus["not executed"], name: "Not Executed", color: "#389cff" }
      ];
      const filteredStatuses = statuses.filter(status => status.y > 0);

      this.pieChartOptions.data[0].dataPoints = filteredStatuses;
    });
  }

  getBugStatus() {
    this.appService.getBugStatus().subscribe((res: any) => {
      console.log(res);
      this.bugChartOptions = {
        exportEnabled: true,
        title: {
          text: "Execution status for each project"
        },
        axisX: {
          title: "Project Name"
        },
        axisY: {
          title: "Testcase execution status"
        },
        toolTip: {
          shared: true
        },
        legend: {
          horizontalAlign: "right",
          verticalAlign: "center",
          reversed: true
        },
        data: [{
          type: "stackedColumn100",
          name: "Pass",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#00ca4d",
          dataPoints: []
        }, {
          type: "stackedColumn100",
          name: "Fail",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#ee0000",
          dataPoints: []
        },
        {
          type: "stackedColumn100",
          name: "Not Executed",
          showInLegend: "true",
          indexLabel: "#percent %",
          indexLabelPlacement: "inside",
          indexLabelFontColor: "white",
          color: "#389cff",
          dataPoints: []
        }]
      }
      const bugStatus = res;
      bugStatus.forEach((element: any) => {
        this.bugChartOptions.data[0].dataPoints.push({ y: element["pass"], label: element["name"] });
        this.bugChartOptions.data[1].dataPoints.push({ y: element["done"], label: element["name"] });
        this.bugChartOptions.data[2].dataPoints.push({ y: element["not executed"], label: element["name"] });
      });
    });
  }
}
