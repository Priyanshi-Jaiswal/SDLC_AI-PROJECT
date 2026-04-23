import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddFunctionalReqComponent } from './add-functional-req.component';

describe('AddFunctionalReqComponent', () => {
  let component: AddFunctionalReqComponent;
  let fixture: ComponentFixture<AddFunctionalReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddFunctionalReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddFunctionalReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
