#include <cmath>
#include <iomanip>
#include <iostream>
int main(){
 for(int ekf=0;ekf<2;ekf++){
  double q=0,w=0,a=1,b=0,c=1,t=0,ss=0,r=.0064;
  for (int k=1;k<=120;k++){
    double d=k%3 ? .05 : .08; t+=d;
    double truth=.8*t+.16*std::sin(2*t), z=truth+.08*std::sin(17*t);
    q+=d*w; a+=2*d*b+d*d*c+.1*d*d*d; b+=d*c+.15*d*d; c+=.3*d;
    if(k%9>1) for(int j=0;j<(ekf?2:1);j++){
      double h=1, e=std::atan2(std::sin(z-q),std::cos(z-q));
      if(ekf&&j==0){h=std::cos(q);e=std::sin(z)-std::sin(q);}
      if(ekf&&j==1){h=-std::sin(q);e=std::cos(z)-std::cos(q);}
      double s=h*h*a+r,u=a*h/s,v=b*h/s,A=1-u*h;
      q+=u*e;w+=v*e;c+=-2*v*h*b+v*v*h*h*a+v*v*r;
      b=A*(b-v*h*a)+u*v*r;a=A*A*a+u*u*r;
    }
    if(!(a>0&&c>0&&a*c>=b*b-1e-12)) return 1;
    ss+=(q-truth)*(q-truth);
  }
  double rmse=std::sqrt(ss/120);
  if(std::fabs(rmse-(ekf?.03931377243:.03934952042))>1e-8) return 2;
  std::cout << ekf << " " << std::fixed << std::setprecision(12) << q << " " << w << " " << rmse << '\n';
 }
 return 0;
}
