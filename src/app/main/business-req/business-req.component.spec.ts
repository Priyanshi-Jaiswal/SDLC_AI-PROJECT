import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BusinessReqComponent } from './business-req.component';

describe('BusinessReqComponent', () => {
  let component: BusinessReqComponent;
  let fixture: ComponentFixture<BusinessReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [BusinessReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BusinessReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
